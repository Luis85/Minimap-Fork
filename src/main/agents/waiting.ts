/**
 * Was gerade nicht beginnen darf, und warum (AGENT-28, AGENT-N5): beschlossene Wirkungen, die ruhen, und Nachrichten,
 * die der Agent noch gar nicht liest. Der Chat zeigt beides unter der Nachricht als angehalten mit Grund.
 *
 * - **Fenster geschlossen:** Eine Nachricht aus einer geschlossenen Umgebung wartet auf ihr Öffnen (E250). Ein
 *   beschlossener Gedanke hält dabei die nächsten Nachrichten seines Chats auf; der Nutzer kann ihn abbrechen (`cancel`).
 *   Eine andere darin, deren eigenes Fenster offen ist, nennt genau das (`other-window-closed`, AG2), ob sie früher oder
 *   später geschrieben ist (AG5).
 * - **Ordner gelöscht:** Dieses Fenster geht nie wieder auf. Die Nachricht wartet dann nicht, sondern endet einmal mit
 *   `folder-missing`, und der Chat geht weiter. Ob der Ordner fehlt, fragen jeder Weckruf und jede Übersicht neu
 *   (`look`): Ein Ereignis gibt es dazu nicht.
 * - **Antwort wartet auf eine Sperre (M2-24, L1):** Den Grund nennt ihre Nachricht, auch neben dem eines gescheiterten
 *   oder gestoppten Gedankens, und jede, die im selben Chat hinter ihr steht.
 * - **Nachricht gerade nicht zu lesen (AG4):** Ein Programm hält ihre Datei oder ihren Chat; sie wartet wie auf eine
 *   Sperre, die übrigen Chats nicht.
 */
import type { PlannedEffect, World } from '../../shared/agents/world'
import { ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { MAX_AGENT_WORK, type AgentHalt, type AgentWork } from '../../shared/contract/minimap-agents'
import type { AgentHalts } from '../ports/agent-chats'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ThoughtSession } from './think'

/** Eine beschlossene Wirkung, die auszuführen ist. */
export interface Due {
  chat: string
  effect: PlannedEffect
  /** Der Text einer schon begonnenen Antwort: Sie geht mit demselben noch einmal hinaus. */
  text?: string | undefined
  /** Diese Antwort nahm der Chat gerade nicht an, oder es war nicht festzustellen; die Laufzeit fragt von selbst erneut. */
  again?: boolean
  /** Die Session eines Gedankens, dessen Beginn eine Pause zurücknahm. */
  session?: ThoughtSession
}

/** Alle beschlossenen und begonnenen Wirkungen, die noch kein Ergebnis haben. */
export const unfinished = ({ chats }: World) =>
  Object.entries(chats).flatMap(([chat, { receipts }]) =>
    Object.values(receipts).flatMap(({ effect, state, text }) =>
      state === 'planned' || state === 'sent' ? [{ chat, effect, state, text }] : []
    )
  )

interface Unread {
  chat: string
  id: string
  environment: AbsolutePath
  unreadable?: true
}

interface WaitingParts {
  world(): World
  isOpen(environment: AbsolutePath): boolean
  /** Was die Inbox anhält, soweit bekannt. */
  halts(): AgentHalts | undefined
  /** Nimmt der Chat fertige Antworten schon länger nicht an (`locks.ts`)? */
  locked(): boolean
  /** Sind einzelne Nachrichten schon länger nicht zu lesen (`locks.ts`)? */
  unreadable(): boolean
  files: Pick<EnvironmentFiles, 'kind'>
  /** Der Stand hat sich geändert. */
  changed(): void
  /** Weckt den Agenten. */
  wake(): void
}

export function createWaiting({ world, isOpen, halts, locked, unreadable, files, changed, wake }: WaitingParts) {
  const rested: Due[] = []
  let unread: readonly Unread[] = []
  /** Geschlossene Umgebungen, deren Ordner es nicht mehr gibt. */
  const gone = new Set<AbsolutePath>()
  /** Nachrichten, deren wartenden Gedanken der Nutzer abbrach. */
  const canceled = new Set<string>()
  const keyOf = (chat: string, message: string) => JSON.stringify([chat, message])

  const messageOf = (chat: string, id: string) => world().chats[chat]?.messages.find((message) => message.id === id)
  const environmentOf = ({ chat, effect }: Due) =>
    messageOf(chat, effect.message)?.environment as AbsolutePath | undefined
  const isGone = (environment: AbsolutePath) => !isOpen(environment) && gone.has(environment)
  const isClosed = (environment: AbsolutePath) => !isOpen(environment) && !gone.has(environment)

  /**
   * Muss sie warten, weil der Nutzer anhält oder ihre Umgebung geschlossen ist? Eine Antwort wartet auf keines: Sie
   * beendet, was schon lief.
   */
  function waits(due: Due, paused: (chat: string) => boolean): boolean {
    if (due.effect.kind === 'write-reply') return false
    const from = environmentOf(due)
    return paused(due.chat) || (!!from && isClosed(from))
  }

  /** Ruht zu dieser Nachricht etwas, das nur das Öffnen ihres Fensters weiterbringt? */
  const isStuck = (due: Due, chat: string, message: string): boolean =>
    due.chat === chat && due.effect.message === message && waits(due, () => false)

  const haltOf = (chat: string, environment: string): AgentHalt | undefined =>
    halts()?.all ??
    (halts()?.chats.includes(chat) ? 'chat-paused' : undefined) ??
    (isClosed(environment as AbsolutePath) ? 'window-closed' : undefined)

  /** Stellt fest, welche geschlossenen Umgebungen es nicht mehr gibt: die von allem, was wartet, und diese. */
  async function look(environments: readonly (AbsolutePath | undefined)[] = []): Promise<void> {
    const waiting = [...rested.map(environmentOf), ...unread.map(({ environment }) => environment)]
    for (const environment of new Set([...environments, ...waiting])) {
      if (!environment) continue
      const kind = isOpen(environment) ? 'folder' : await files.kind(environment, ROOT_ENTRY)
      if (typeof kind === 'object' && kind.reason === 'missing') gone.add(environment)
      else gone.delete(environment)
    }
  }

  /** Wartet noch etwas auf ein Fenster, dessen Ordner es nicht mehr gibt? Dann endet es mit dem nächsten Weckruf. */
  function isOverdue(): boolean {
    const over = (chat: string, from: AbsolutePath | undefined) => !!from && isGone(from) && !haltOf(chat, from)
    return (
      unread.some((message) => !message.unreadable && over(message.chat, message.environment)) ||
      rested.some((due) => due.effect.kind !== 'write-reply' && over(due.chat, environmentOf(due)))
    )
  }

  const rests = (chat: string, effectId: string): boolean =>
    rested.some((one) => one.chat === chat && one.effect.effectId === effectId)

  /**
   * Hält eine Sperre schon länger die Antwort zu dieser Nachricht auf, ohne Nachricht irgendeine des Chats? Auch eine,
   * die erst ein Profil des Projekts aufhielt: Ist es weg, wartet sie nur noch auf die Sperre (M2-24).
   */
  const isLocked = (chat: string, message?: string): boolean =>
    locked() &&
    rested.some(
      (due) =>
        due.effect.kind === 'write-reply' &&
        due.chat === chat &&
        (message === undefined || due.effect.message === message)
    )

  /**
   * Was den Chat aufhält: eine Antwort, die auf eine Sperre wartet, oder ein Gedanke, der auf sein geschlossenes Fenster
   * wartet. Läuft darin noch etwas, wartet das Nächste darauf.
   */
  function blockerOf(chat: string): AgentHalt | undefined {
    if (unfinished(world()).some((one) => one.chat === chat && !rests(chat, one.effect.effectId))) return undefined
    if (isLocked(chat)) return 'delivery-waiting'
    return rested.some((due) => due.chat === chat && waits(due, () => false)) ? 'other-window-closed' : undefined
  }

  /** Der Stand einer Nachricht, die noch keine Antwort hat, mit dem Grund. */
  function explainedOpen(work: AgentWork, environment: string): AgentWork {
    const halted = haltOf(work.chat, environment) ?? blockerOf(work.chat)
    const stoppable = rested.some((due) => isStuck(due, work.chat, work.message))
    return { ...work, ...(halted && { halted }), ...(stoppable && { stoppable }) }
  }

  /** Der Stand mit dem Grund. */
  function explained(work: AgentWork): AgentWork {
    // Eine Antwort, die nur noch hinausgeht, hält allein eine Sperre auf, auch die Meldung zu einem Fehlschlag.
    if (isLocked(work.chat, work.message)) return { ...work, halted: 'delivery-waiting' }
    const message = messageOf(work.chat, work.message)
    const isOpenYet = message?.state === 'unanswered' || message?.state === 'in-thought'
    return work.state === 'queued' && isOpenYet ? explainedOpen(work, message.environment) : work
  }

  return {
    rest: (due: Due): void => void rested.push(due),
    rests,
    /** Wartet eine Antwort (`any`), auch eine, die ein Profil des Projekts aufhielt; `again`: eine, die von selbst erneut fragt? */
    replies: () => ({
      any: rested.some(({ effect }) => effect.kind === 'write-reply'),
      again: rested.some(({ again }) => again)
    }),
    waits,
    /** Ruht etwas, das aus dieser Umgebung kommt? */
    awaits: (environment: AbsolutePath): boolean =>
      unread.some((message) => message.environment === environment) ||
      rested.some((due) => environmentOf(due) === environment),
    messageOf,
    environmentOf,
    /** Gibt es den Ordner ihrer Nachricht nicht mehr? Dann endet sie, ohne zu beginnen; eine Antwort geht hinaus. */
    isLost(due: Due): boolean {
      const from = due.effect.kind === 'write-reply' ? undefined : environmentOf(due)
      return !!from && isGone(from)
    },
    isGone,

    /** Nimmt heraus, was nicht mehr warten muss. */
    ready(paused: (chat: string) => boolean): Due[] {
      const all = rested.splice(0)
      rested.push(...all.filter((due) => waits(due, paused)))
      return all.filter((due) => !waits(due, paused))
    },

    look,
    /** Sieht neu nach, ohne dass jemand darauf wartet, und weckt den Agenten, wenn Wartendes jetzt endet. */
    async lookAgain(): Promise<void> {
      await look()
      if (isOverdue()) wake()
    },

    /** Die neuen Nachrichten, die der Agent jetzt liest; die übrigen stehen mit ihrem Grund im Stand. */
    readable<M extends Unread>(messages: readonly M[], paused: (chat: string) => boolean): M[] {
      const rests = (message: Unread) => message.unreadable || paused(message.chat) || isClosed(message.environment)
      const before = JSON.stringify(unread)
      unread = messages.filter(rests).map(({ chat, id, environment, unreadable: held }) => ({
        ...{ chat, id, environment },
        ...(held && { unreadable: held })
      }))
      if (JSON.stringify(unread) !== before) changed()
      return messages.filter((message) => !rests(message))
    },

    /** Bricht einen Gedanken ab, der auf sein geschlossenes Fenster wartet; das Ergebnis führt ihn zu Ende. */
    cancel(chat: string, message: string): Due | undefined {
      const at = rested.findIndex((due) => isStuck(due, chat, message))
      if (at < 0) return undefined
      canceled.add(keyOf(chat, message))
      return rested.splice(at, 1)[0]
    },
    /** Brach der Nutzer ihn ab? Auch der Gedanke nach einem abgebrochenen Lesen beginnt dann nicht. */
    isCanceled: ({ chat, effect }: Due): boolean =>
      effect.kind !== 'write-reply' && canceled.has(keyOf(chat, effect.message)),

    /** Der Stand je Nachricht mit den Gründen, Offenes weiter vorn, dazu die noch nicht gelesenen Nachrichten. */
    explain(work: readonly AgentWork[]): AgentWork[] {
      const known = new Set(work.map(({ chat, message }) => keyOf(chat, message)))
      const waiting = unread.flatMap(({ chat, id, environment, unreadable: held }): AgentWork[] => {
        if (known.has(keyOf(chat, id)) || messageOf(chat, id)) return []
        const halted = haltOf(chat, environment) ?? (held && unreadable() ? 'delivery-waiting' : undefined)
        return [{ chat, message: id, state: 'queued', ...(halted && { halted }) }]
      })
      const ended = work.findIndex(({ state }) => state !== 'queued' && state !== 'running')
      const open = ended < 0 ? work.length : ended
      const told = work.map(explained)
      return [...told.slice(0, open), ...waiting, ...told.slice(open)].slice(0, MAX_AGENT_WORK)
    }
  }
}
