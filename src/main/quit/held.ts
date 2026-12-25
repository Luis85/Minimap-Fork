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
import type { Session } from '../../shared/session'
import { runningAmong, type CountedSessions } from './quit'
import { runningShells } from './running-shells'

interface HeldParts {
  sessions: {
    openWindowSessions(options: { fresh: boolean }): Promise<Session[]>
    statusKnown(): boolean
    /** War ihr Status schon bekannt und ging verloren, solange eine Umgebung offen ist? */
    statusLost(): boolean
    asksStatus(): boolean
  }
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
  /**
   * Alles, der wichtigste Grund zuerst. Vor dem Beenden noch einmal `now` fragen: Inzwischen kann etwas begonnen haben.
   * `fresh: false` nimmt das vorhandene Inventar der Sessions statt alle Transkripte neu zu lesen: gut genug zum Warten,
   * nie zum Beenden.
   */
  by(options?: { fresh?: boolean }): Promise<CoreHeldReason | undefined>
}

/**
 * Sagte die Liste nichts über diese Session, etwa weil nur ihr Konto nicht antwortete? Steht sie darin ohne Status, ist
 * sie gestoppt, gescheitert oder gerade fertig (`track` in `listed-activity.ts`); einen Ort hat sie dann.
 */
const untold = ({ status, location }: Session): boolean =>
  status === undefined && (location === undefined || location === 'app')

/**
 * Läuft eine Session der offenen Umgebungen? `unknown`: Von einer ist der Status nicht bekannt, etwa weil
 * `claude agents` scheitert (KERN33-4). War er bekannt und ging verloren, gilt das auch ohne gelistete Session: Eine
 * laufende im Hintergrund hat anfangs kein Transkript (KERN33-12). War er nie bekannt und gibt es keine Session, oder
 * fragt Minimap keinen Agenten, ist nichts unbekannt; sonst hielte ein Rechner ohne Claude den Kern für immer.
 */
async function sessionsRun({ sessions, terminals }: HeldParts, fresh: boolean): Promise<boolean | 'unknown'> {
  const all = await sessions.openWindowSessions({ fresh })
  if (runningAmong(all, terminals).length > 0) return true
  // Erst nach dem Lesen fragen: Währenddessen kann der Stand verloren gehen.
  if (!sessions.asksStatus()) return false
  if (sessions.statusLost()) return 'unknown'
  const counted = all.filter(({ archived }) => !archived)
  return counted.some((session) => !sessions.statusKnown() || untold(session)) && 'unknown'
}

export function coreHeld(parts: HeldParts): CoreHeld {
  const { terminals, nativeSessions, contributions, log } = parts
  const sessionRuns = (): boolean => nativeSessions.runningCount() > 0 || terminals.anyStopping()

  function now(): CoreHeldReason | undefined {
    if (sessionRuns()) return 'session-running'
    if (contributions.running() > 0) return 'work-running'
    if (nativeSessions.outstanding() && !nativeSessions.flushHistory()) return 'unsaved-changes'
    return parts.hasOpenWindow() ? 'window-open' : undefined
  }

  async function by({ fresh = true }: { fresh?: boolean } = {}): Promise<CoreHeldReason | undefined> {
    if (sessionRuns()) return 'session-running'
    const unknown = (operation: string) => (error: unknown) => {
      log.error(operation, error)
      return 'unknown' as const
    }
    const [running, programs, unsaved] = await Promise.all([
      sessionsRun(parts, fresh).catch(unknown('core.held.sessions')),
      runningShells(terminals).then((count) => count > 0, unknown('core.held.programs')),
      parts.unsaved().catch(unknown('core.held.unsaved'))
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
