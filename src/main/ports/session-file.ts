import type { SessionRecord } from '../../shared/sessions/session-record'
import type { StoredFile } from './call-files'

export interface TurnProcess {
  pid: number
  exited(pid: number): boolean
}

export interface SessionFile extends StoredFile {
  turnProcess?: TurnProcess
  decorate?(row: SessionRecord): SessionRecord
}
