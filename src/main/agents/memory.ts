/**
 * Das Gedächtnis eines Agenten (agents-actors-and-personas/71): sein Weltbild und das Journal dahinter. Eine Zeile gilt
 * erst, wenn sie geschrieben ist.
 *
 * Lässt sich das Journal gerade nicht schreiben oder öffnen, unter Windows etwa wegen eines Virenscanners, versucht es
 * das Gedächtnis erneut (AGENT-11): von selbst in wachsenden Abständen (`retry.ts`) und beim nächsten Ereignis (`nudge`).
 * Was schon geschah, das Ergebnis eines Gedankens oder ein Beginn, wartet solange hier in `record`, und alles Weitere
 * hinter ihm in der Reihe der Takte; darum läuft kein Turn ohne geschriebenen Beginn. Nur eine neue Nachricht wartet
 * nicht hier, sondern im Chat, und `again` liest sie neu. Ein unlesbares Journal bleibt endgültig (`unreadable`): Der
 * Agent ruht, statt ohne Beleg zu handeln. Das Weltbild hält lange Texte ganz, das Journal gekürzt.
 */
import { apply, emptyWorld, type JournalEntry, type World } from '../../shared/agents/world'
import type { Logger } from '../ports/logger'
import type { AgentJournal, JournalRefusal } from './journal'
import { createRetry } from '../../shared/util/retry'

interface MemoryParts {
  open(): Promise<AgentJournal | JournalRefusal>
  /** Das Weltbild oder der Ausfall hat sich geändert. */
  changed(): void
  /** Nach einem Ausfall: Die Chats neu lesen und, wenn nötig, das Journal öffnen. */
  again(): void
  /** Die App endet. */
  ending: AbortSignal
  log: Pick<Logger, 'error'>
}

const isMessage = (entry: JournalEntry) => entry.kind === 'tick' && entry.input.type === 'message'

export function createMemory({ open, changed, again, ending, log }: MemoryParts) {
  let world: World = emptyWorld()
  let journal: AgentJournal | undefined
  let unreadable = false
  let late = false
  /** Eine Nachricht fand im Journal keinen Platz und wartet im Chat. */
  let refused = false
  /** Eine Zeile wartet auf den nächsten Versuch. */
  let resume: (() => void) | undefined
  const retry = createRetry(() => (resume ? resume() : again()))
  ending.addEventListener(
    'abort',
    () => {
      retry.stop()
      resume?.()
    },
    { once: true }
  )

  function failed(lasting: boolean): void {
    if (lasting) retry.stop()
    else retry.later()
    if (unreadable || (late && !lasting)) return
    if (lasting) unreadable = true
    else late = true
    log.error('agents.journal', lasting ? 'journal-unreadable' : 'journal-unavailable')
    changed()
  }

  /** `true`, wenn bis eben etwas wartete. */
  function recovered(): boolean {
    const was = late
    late = false
    if (was) retry.stop()
    return was
  }

  /** Die Zeile steht im Journal. */
  function applied(entry: JournalEntry): void {
    world = apply(world, entry)
    const waited = recovered()
    changed()
    // Nachrichten, die während des Ausfalls kamen, stehen noch im Chat.
    if (waited) again()
  }

  return {
    /** Der letzte geschriebene Stand. */
    get world() {
      return world
    },
    /** Ist das Journal offen? */
    opened: () => !!journal,
    unreadable: () => unreadable,
    /** Wartet etwas darauf, dass das Journal wieder geht? */
    late: () => late,

    /** Öffnet das Journal, höchstens einmal mit Erfolg; `true` nur dabei. */
    async open(): Promise<boolean> {
      if (journal || unreadable || ending.aborted) return false
      const found = await open()
      if ('reason' in found) {
        failed(found.reason === 'journal-unreadable')
        return false
      }
      journal = found
      world = found.world
      recovered()
      return true
    },

    /**
     * Schreibt die Zeile, dann erst gilt sie. `false`: Sie steht nicht im Journal, und der Agent handelt nicht nach ihr.
     * Findet nur eine neue Nachricht keinen Platz, bleibt sie im Chat offen, bis Begonnenes erledigt ist (`freed`).
     */
    async record(entry: JournalEntry): Promise<boolean> {
      while (journal && !unreadable && !ending.aborted) {
        const result = await journal.append(entry, world)
        if (result === 'written') {
          applied(entry)
          return true
        }
        if (result === 'full' && isMessage(entry)) {
          refused = true
          log.error('agents.journal', 'journal-full')
          return false
        }
        // Endete er währenddessen, ist seine Umgebung vielleicht schon weg; dann ruht er ohnehin.
        if (ending.aborted) return false
        failed(result !== 'failed')
        if (result !== 'failed' || isMessage(entry)) return false
        await new Promise<void>((resolve) => (resume = resolve))
        resume = undefined
      }
      return false
    },

    /** Eine Zustellung ist zu Ende: `true`, wenn seit dem letzten Mal eine Nachricht keinen Platz fand. */
    freed(): boolean {
      const was = refused
      refused = false
      return was
    },

    /** Ein neues Ereignis: Was wartet, versucht es sofort noch einmal, und die Versuche zählen von vorn. */
    nudge(): void {
      retry.reset()
      resume?.()
    },

    /** Keine Nachricht wartet mehr auf das Journal: Der Chat ist gelesen, oder das letzte Fenster ist zu. */
    idle(): void {
      if (resume) return
      retry.stop()
      if (journal && recovered()) changed()
    }
  }
}
