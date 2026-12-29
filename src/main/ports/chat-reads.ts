/** Bis wohin jeder Chat gelesen ist (remote-control/294), am Rechner: Jedes Gerät zeigt dasselbe. */
import type { SessionId } from '../../shared/brands'

export interface ChatReadStore {
  /** Seit wann Minimap es sich merkt (ms seit 1970). Was früher begann, gilt als gelesen. */
  since(): number
  /** Die Nummer des letzten gesehenen Ereignisses; fehlt, solange niemand den Chat ansah. */
  of(session: SessionId): number | undefined
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  mark(session: SessionId, sequence: number): boolean
  /** Der Chat ist gelöscht. `false`: Es ließ sich nicht speichern. */
  forget(session: SessionId): boolean
}
