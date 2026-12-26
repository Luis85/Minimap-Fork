/**
 * Was gerade gesperrt ist, etwa während eines Commits, und das erneute Fragen danach (AGENT-N2, AGENT-31, M2-24): ob der
 * Ordner sagt, wem die Adresse gehört und was offen ist (`address`), und ob der Chat eine fertige Antwort annimmt
 * (`replies`). Beides zählt für sich: Dass die Chats lesbar sind, sagt noch nicht, dass sie eine Antwort annehmen.
 * Ebenso ein einzelner Chat, den gerade niemand lesen kann (`chats`, AG4): Die übrigen laufen dabei weiter, und eine
 * Antwort, die dort ankommt, sagt nichts über die, die noch warten.
 *
 * - **Grund:** Erst wenn auch ein neuer Versuch scheitert, gilt es als gesperrt (`locked`), wie in `windows.ts`: Eine
 *   Sperre von weniger als einer Sekunde, wie sie jeder Commit kurz setzt, zeigt niemand.
 * - **Dauer:** Beides fragt weiter, solange ein Fenster offen ist: Der Text zu `delivery-waiting` sagt es zu (L3). Eine
 *   fertige Antwort bleibt dabei dicht, ohne eine fragt der Agent nach einer guten halben Stunde seltener; ein Ereignis
 *   oder ein Blick auf ihn (`look`) bringt den nächsten Versuch gleich.
 */
import type { AbsolutePath } from '../../shared/brands'
import { createEndlessRetry, createRetry, type Retry } from '../../shared/util/retry'
import type { AgentChats } from '../ports/agent-chats'
import type { Logger } from '../ports/logger'

/** Wem die Adresse gehört: diesem Agenten, sonst jemandem, etwa einem Profil des Projekts, oder gerade nicht zu sagen. */
export type Owner = 'agent' | 'other' | 'unsure'

/** Ob eine fertige Antwort wartet, und ob eine davon von selbst erneut fragt (`waiting.ts`). */
interface WaitingReplies {
  any: boolean
  again: boolean
}

interface LockParts {
  /** Ist noch ein Fenster offen, das fragt? */
  asks(): boolean
  /** Fragt noch einmal. */
  again(): void
  /** Etwas gilt jetzt als gesperrt oder nicht mehr. */
  changed(): void
  log: Pick<Logger, 'error'>
}

function createLock({ asks, again, changed }: LockParts, retryOf: (run: () => void) => Retry) {
  let asked = false
  let locked = false
  const retry = retryOf(() => {
    asked = true
    again()
  })

  function set(next: boolean): void {
    if (locked === next) return
    locked = next
    changed()
  }

  return {
    locked: () => locked,
    /** Gerade ging es nicht: bald erneut fragen. */
    unsure(): void {
      if (!asks()) return
      retry.later()
      if (asked) set(true)
    },
    /** Es ging. */
    settled(): void {
      asked = false
      retry.reset()
      set(false)
    },
    /** Jemand sieht hin: Steht nur noch ein seltener Versuch aus, beginnen sie von vorn. */
    look(): void {
      if (!locked || !asks() || retry.isSoon()) return
      retry.reset()
      retry.later()
    },
    /** Es gibt ein neues Ereignis: Die Versuche beginnen von vorn. */
    fresh: retry.reset,
    /** Niemand fragt mehr. */
    stop(): void {
      retry.stop()
      asked = false
      locked = false
    }
  }
}

export function createLocks(parts: LockParts) {
  const { changed, log } = parts
  const told = () => {
    if (address.locked()) log.error('agents.halted', 'delivery-waiting')
    changed()
  }
  const address = createLock({ ...parts, changed: told }, createEndlessRetry)
  const chats = createLock(parts, createEndlessRetry)
  const replies = createLock(parts, (run) => createRetry(run, Infinity))
  /** Antworten, die der Chat schon einmal nicht annahm, bis sie ankommen. */
  const refused = new Set<string>()
  /** Wem die Adresse zuletzt gehörte; eine Instanz entsteht nur, wo sie dem Agenten gehört. */
  let owner: Owner = 'agent'
  /** Mit dem Besitzer wechselt, ob die Übersicht den Agenten zeigt: Das erfahren die Fenster (G2). */
  function belongs(next: Exclude<Owner, 'unsure'>): Owner {
    if (owner !== next) changed()
    return (owner = next)
  }
  return {
    address,
    belongs,
    /** Gehört die Adresse, soweit bekannt, dem Agenten? Während einer Sperre gilt, was davor war. */
    isOwn: () => owner === 'agent',
    /** Ob gerade Nachrichten in einzelnen Chats nicht zu lesen sind. */
    chats: { locked: chats.locked, found: (unreadable: boolean) => (unreadable ? chats.unsure() : chats.settled()) },
    replies: {
      locked: replies.locked,
      /** Der Chat nahm diese Antwort gerade nicht an. */
      refused(effectId: string): void {
        refused.add(effectId)
        replies.unsure()
      },
      /** Diese Antwort ist zugestellt oder endgültig gescheitert. */
      settled(effectId: string): void {
        refused.delete(effectId)
        if (!refused.size) replies.settled()
      }
    },
    /** Jemand sieht auf den Agenten. */
    look(): void {
      address.look()
      chats.look()
    },
    /** Wem `rootOf` die Adresse gibt. */
    ownerOf(found: Awaited<ReturnType<AgentChats['rootOf']>>, root: AbsolutePath, answers: WaitingReplies): Owner {
      if (found === root) return belongs('agent')
      if (typeof found !== 'object') {
        // Die Antwort fragt weiter, auch wenn gerade ein anderer Prozess in den Chat schreibt.
        if (answers.again) replies.unsure()
        address.settled()
        return belongs('other')
      }
      // Ein Profil des Projekts, das eine Antwort aufhielt, kann während der Sperre verschwunden sein (L2).
      if (answers.any) replies.unsure()
      address.unsure()
      return 'unsure'
    },
    fresh(): void {
      address.fresh()
      chats.fresh()
      replies.fresh()
    },
    stop(): void {
      address.stop()
      chats.stop()
      replies.stop()
    }
  }
}
