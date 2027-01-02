/** Das Session-Register teilt sich die Datei mit dem Autopiloten. Nur ein sicher beendeter Prozess gibt seine Einzelturns frei. */
import type { SessionRecord } from '../../shared/sessions/session-record'
import type { StoredFile } from './call-files'
import type { StoredWrite } from './stored-content'

export interface TurnProcess {
  pid: number
  /** Startzeit in Millisekunden seit 1970, für alle Register des eigenen Prozesses gleich. */
  startedAt: number
  /** Vom Betriebssystem belegter Start, auch für fremde Prozesse, sofern verlässlich lesbar. */
  startOf?(pid: number): string | undefined
  exited(pid: number): boolean
}

export interface SessionFile extends StoredFile {
  /** Wie `update`, ohne den Hauptthread auf die Platte warten zu lassen; Zusagen in `AppData.updateBehind`. */
  updateBehind?: ((change: Parameters<StoredFile['update']>[0]) => Promise<StoredWrite>) | undefined
  turnProcess?: TurnProcess
  decorate?(row: SessionRecord): SessionRecord
}
