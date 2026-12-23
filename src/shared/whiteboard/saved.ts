/**
 * Gespeicherte Whiteboards zwischen Oberfläche und Hauptprozess (app-whiteboards/05, 06): die Datei, die Seite, zu der
 * eines gehört, wohin gespeichert wird und warum etwas nicht ging. Nur Daten; das Format der Datei steht in `file.ts`.
 */
import type { EntryPath } from '../brands'
import type { StoredWindowTab } from '../contract/stored-tabs'
import { FILE_REASONS } from '../file-problem'
import type { Board } from './board'

export const PAGE_LIMITS = { key: 100_000, title: 1_000 } as const

/** So groß darf die Datei eines Whiteboards sein. */
export const WHITEBOARD_BYTES = 10_000_000

/**
 * Die Seite, zu der ein Whiteboard gehört. `view`: womit die App nach einem Neustart dorthin findet; sie fehlt bei
 * einer Seite, die einen Neustart nicht übersteht (etwa ein Terminal). `key` ist nur zum Lesen für Menschen.
 */
export interface WhiteboardPage {
  key: string
  title: string
  view?: StoredWindowTab
}

/** Eine gespeicherte Datei; `version`: das Kennzeichen des gelesenen Stands. */
export interface WhiteboardFile {
  path: EntryPath
  name: string
  version: string
}

export interface ListedWhiteboard extends WhiteboardFile {
  page?: WhiteboardPage
}

/**
 * Wohin gespeichert wird.
 * - `new`: eine neue Datei mit diesem Namen; gibt es ihn schon, `exists`.
 * - `page`: eine neue Datei mit dem Namen der Seite; ist er vergeben, zählt er weiter.
 * - `file`: die Datei `path`, solange sie noch `version` ist, sonst `changed`; `version` `null` überschreibt nach
 *   Rückfrage.
 */
export type WhiteboardTarget =
  | { kind: 'new'; name: string }
  | { kind: 'page'; page: WhiteboardPage }
  | { kind: 'file'; path: EntryPath; version: string | null; page?: WhiteboardPage }

export interface WhiteboardSave {
  board: Board
  target: WhiteboardTarget
}

export const WHITEBOARD_REASONS = [
  ...FILE_REASONS,
  'folder-not-open',
  'invalid-name',
  'not-a-whiteboard',
  'newer-version'
] as const
export type WhiteboardReason = (typeof WHITEBOARD_REASONS)[number]
