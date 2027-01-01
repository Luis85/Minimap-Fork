/** Das Session-Register teilt sich die Datei mit dem Autopiloten. Nur ein sicher beendeter Prozess gibt seine Einzelturns frei. */
import type { SessionRecord } from '../../shared/sessions/session-record'
import type { StoredFile } from './call-files'

export interface TurnProcess {
  pid: number
  /** Startzeit in Millisekunden seit 1970, für alle Register des eigenen Prozesses gleich. */
  startedAt: number
  /** Vom Betriebssystem belegter Start, auch für fremde Prozesse, sofern verlässlich lesbar. */
  startOf?(pid: number): string | undefined
  exited(pid: number): boolean
  /** Nur die belegte Wurzel einer früheren eigenen PTY, nie der Kern oder ein Anbieter-Server. */
  terminalPending?(pid: number, stamp: string): boolean
  stopTerminal?(pid: number, stamp: string, force: boolean): Promise<boolean>
}

export interface SessionFile extends StoredFile {
  turnProcess?: TurnProcess
  decorate?(row: SessionRecord): SessionRecord
}
