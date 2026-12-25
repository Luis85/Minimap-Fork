/**
 * Was einen Kern aus `minimap serve` hält (E261, E263, agenten-zugriff/33). Nur hier entschieden, für jeden Weg, ihn zu
 * beenden: `minimap stop`, das erste Strg+C, ein Signal und das geschlossene Terminal. Hält etwas, endet nichts, und
 * niemand wird gefragt: Ohne Fenster sähe die Rückfrage aus `quit.ts` keiner.
 *
 * Gezählt wird, was auch die Rückfrage beim Beenden zählt, mit zwei Unterschieden. Was sich nicht feststellen lässt,
 * hält (`not-checked`), statt als „nichts“ zu gelten. Und Sessions zählen, solange ihr Ordner in einem Fenster offen
 * ist, auch im Tray; `claude --bg` in anderen Ordnern beendet der Kern nicht.
 */
import type { CoreHeldReason } from '../../shared/agent-api/own-commands'
import type { Logger } from '../ports/logger'
import { runningSessions, type CountedSessions } from './quit'
import { runningShells } from './running-shells'

interface HeldParts {
  sessions: { openWindowSessions: CountedSessions['openSessions'] }
  terminals: CountedSessions['terminals'] & Parameters<typeof runningShells>[0] & { anyStopping(): boolean }
  nativeSessions: { runningCount(): number; outstanding(): boolean; flushHistory(): boolean }
  /** Die laufende Arbeit der Erweiterungen. */
  contributions: { running(): number }
  /** Hat eine Seite Ungespeichertes, auch hinter einem verborgenen Fenster? `unknown`: Eine antwortete nicht. */
  unsaved(): Promise<boolean | 'unknown'>
  hasOpenWindow(): boolean
  log: Pick<Logger, 'error'>
}

export interface CoreHeld {
  /** Was ohne Warten feststeht; `undefined` heißt noch nicht, dass nichts hält. */
  now(): CoreHeldReason | undefined
  /** Alles, der wichtigste Grund zuerst. Vor dem Beenden noch einmal `now` fragen: Inzwischen kann etwas begonnen haben. */
  by(): Promise<CoreHeldReason | undefined>
}

export function coreHeld(parts: HeldParts): CoreHeld {
  const { sessions, terminals, nativeSessions, contributions, log } = parts
  const sessionRuns = (): boolean => nativeSessions.runningCount() > 0 || terminals.anyStopping()

  function now(): CoreHeldReason | undefined {
    if (sessionRuns()) return 'session-running'
    if (contributions.running() > 0) return 'work-running'
    if (nativeSessions.outstanding() && !nativeSessions.flushHistory()) return 'unsaved-changes'
    return parts.hasOpenWindow() ? 'window-open' : undefined
  }

  async function by(): Promise<CoreHeldReason | undefined> {
    if (sessionRuns()) return 'session-running'
    const unknown = (what: string) => (error: unknown) => {
      log.error(what, error)
      return 'unknown' as const
    }
    const [running, programs, unsaved] = await Promise.all([
      runningSessions({ openSessions: sessions.openWindowSessions, terminals }).then(
        ({ length }) => length > 0,
        unknown('Laufende Sessions vor dem Ende des Kerns lesen')
      ),
      runningShells(terminals).then((count) => count > 0, unknown('Laufende Programme vor dem Ende des Kerns lesen')),
      parts.unsaved().catch(unknown('Ungespeichertes vor dem Ende des Kerns erfragen'))
    ])
    const held = now()
    if (running === true || held === 'session-running') return 'session-running'
    if (programs === true) return 'program-running'
    if (held === 'work-running') return held
    if (unsaved === true || held === 'unsaved-changes') return 'unsaved-changes'
    return held ?? ([running, programs, unsaved].includes('unknown') ? 'not-checked' : undefined)
  }

  return { now, by }
}
