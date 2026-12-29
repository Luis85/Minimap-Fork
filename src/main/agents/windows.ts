/**
 * Die offenen Fenster und was sie von selbst erneut fragen, solange gerade nicht festzustellen ist, wem die Adresse
 * des Agenten in ihrem Ordner gehört, etwa weil `.git/index.lock` schon lag, als das Fenster öffnete (AGENT-35).
 *
 * Erst wenn auch der erste neue Versuch scheitert, gilt der Ordner als gesperrt (`isLocked`): Dann nennt der Stand den
 * Agenten mit diesem Grund. Erst wenn auch die zweite Wiederholung scheitert, steht der Grund einmal im Protokoll
 * (testarchitektur/118). Alle Fenster eines Ordners teilen sich die Versuche.
 */
import type { AgentDefinition } from '../../shared/agents/model'
import type { AbsolutePath } from '../../shared/brands'
import type { AgentOverview, BrainStop } from '../../shared/contract/minimap-agents'
import { createRetry, type Retry } from '../../shared/util/retry'
import type { Disposable } from '../ports/disposable'

interface OpenFolder {
  windows: number
  retry: Retry
  attempts: number | undefined
  locked: boolean
  reported: boolean
}

interface WindowParts {
  /** Fragt in dieser Umgebung noch einmal. */
  wake(environment: AbsolutePath): void
  /** Ein Ordner gilt jetzt als gesperrt oder nicht mehr. */
  changed(): void
  report(): void
}

/** Der Stand in einem gesperrten Ordner: Ohne seine Chats weiß niemand mehr als den Namen und warum er ruht. */
export const lockedOverview = (
  { id, name }: Pick<AgentDefinition, 'id' | 'name'>,
  brainStop: BrainStop | undefined
): AgentOverview => ({
  ...{ id, name, status: 'halted', halted: 'delivery-waiting', brain: !brainStop },
  ...(brainStop && { brainStop })
})

export function createWindows({ wake, changed, report }: WindowParts) {
  const opened = new Map<AbsolutePath, OpenFolder>()

  function folder(environment: AbsolutePath): OpenFolder {
    const entry: OpenFolder = {
      windows: 0,
      attempts: undefined,
      locked: false,
      reported: false,
      retry: createRetry(() => {
        if (entry.attempts !== undefined) entry.attempts++
        wake(environment)
      })
    }
    opened.set(environment, entry)
    return entry
  }

  return {
    isOpen: (environment: AbsolutePath): boolean => opened.has(environment),
    isLocked: (environment: AbsolutePath): boolean => !!opened.get(environment)?.locked,
    environments: (): ReadonlySet<AbsolutePath> => new Set(opened.keys()),

    /** Nur eine in diesem Versuch begonnene Abfrage darf dessen Scheitern bestätigen. */
    question(environment: AbsolutePath) {
      const entry = opened.get(environment)
      const attempt = entry?.attempts
      return {
        open: () => !!entry && opened.get(environment) === entry,
        unanswered(unsure: (environment: AbsolutePath) => void) {
          if (!entry || opened.get(environment) !== entry) return
          if (entry.attempts === attempt) unsure(environment)
          // Die Übersicht hat inzwischen den Stamm gefunden, aber keine Nachrichten abgeholt.
          // Nur den Weckruf nachholen, die alte Antwort bestätigt keine neue Sperre.
          else if (entry.attempts === undefined) entry.retry.later()
        }
      }
    },

    /** Ein Fenster zeigt diese Umgebung; `closed` läuft, wenn das letzte dort schließt. */
    open(environment: AbsolutePath, closed: () => void): Disposable {
      const entry = opened.get(environment) ?? folder(environment)
      entry.windows++
      let disposed = false
      return {
        dispose() {
          if (disposed || opened.get(environment) !== entry) return
          disposed = true
          if (--entry.windows) return
          opened.delete(environment)
          entry.retry.stop()
          closed()
        }
      }
    },

    /** Ein Weckruf durch eine Nachricht oder ein weiteres Fenster zählt nicht als Wiederholung. */
    unsure(environment: AbsolutePath): void {
      const entry = opened.get(environment)
      if (!entry) return
      if (entry.attempts === undefined) {
        entry.retry.stop()
        entry.attempts = 0
      }
      entry.retry.later()
      if (entry.attempts >= 1 && !entry.locked) {
        entry.locked = true
        changed()
      }
      if (entry.attempts >= 2 && !entry.reported) {
        entry.reported = true
        report()
      }
    },

    /** Hier steht wieder fest, wem die Adresse gehört. */
    settled(environment: AbsolutePath): void {
      const entry = opened.get(environment)
      if (!entry) return
      const before = entry.locked
      // Fand die Übersicht den Stamm zuerst, muss der ausstehende Weckruf die Nachrichten noch abholen.
      entry.retry.reset()
      entry.attempts = undefined
      entry.locked = false
      entry.reported = false
      if (before) changed()
    },

    /** Es gibt ein neues Ereignis: Die Versuche beginnen von vorn. */
    fresh(): void {
      for (const entry of opened.values()) if (entry.reported) entry.retry.reset()
    },
    dispose(): void {
      for (const { retry } of opened.values()) retry.stop()
      opened.clear()
    }
  }
}
