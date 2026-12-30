/** Die eine Aufzeichnung der Leistung (remote-control/361), wie die Agenten-API sie steuert. */
import type { PerformanceRecording } from '../../shared/agent-api/operations/record-performance'

export interface RecordingControl {
  /** Beginnt eine und nennt ihren leeren Stand; `undefined`, wenn schon eine läuft. */
  start(minutes: number): PerformanceRecording | undefined
  /** Beendet die laufende; ihr Ergebnis bleibt lesbar. */
  stop(): PerformanceRecording | undefined
  /** Die laufende oder die letzte. */
  read(): PerformanceRecording | undefined
}
