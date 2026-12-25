import type { LockedRecord, ParsedRecord, PrMeta } from './pr-record.mjs'

/** Zu welchem Pull Request eine Akte gehört, soweit sie es sagt. */
export interface Identity {
  /** Fehlt, wenn der Branch nicht eindeutig lesbar ist. */
  branch: string | undefined
  numbers: number[]
  ids: string[]
}
interface FileText {
  file: string
  /** Fehlen, wenn sich die Datei nicht öffnen ließ. */
  bytes?: Buffer
  text: string
}
export interface RecordFile extends FileText {
  parsed: ParsedRecord | LockedRecord
}
export interface ReadableFile extends FileText {
  parsed: ParsedRecord
  meta: PrMeta
}
/** Eine Datei, die kein Skript schreibt. */
export interface LockedFile extends FileText, LockedRecord, Identity {
  /** Sie kann eine Akte sein; eine README ist keine. */
  possible: boolean
  /** Sie kann eine Akte sein und ist nicht bloß neuer, als das Skript kennt. */
  damaged: boolean
}
export interface RecordFiles {
  records: ReadableFile[]
  locked: LockedFile[]
}
export declare function identityIn(text: string): Identity
export declare function mentionsBranch(text: string, branch: string): boolean
export declare function readRecordFile(file: string): RecordFile
export declare function readListed(file: string): ParsedRecord | undefined
export declare function readRecordFolder(folder: string): RecordFiles
export declare function refuseSynced(files: RecordFiles, branch: string | undefined): void
export declare function refuseNamed(
  locked: LockedFile[],
  key: { id?: string; marker?: string | null; number?: number },
  found: { meta: PrMeta } | null
): void
export declare function refuseNew(files: RecordFiles, branch: string): string[]
