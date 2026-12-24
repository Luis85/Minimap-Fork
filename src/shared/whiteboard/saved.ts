/**
 * Gespeicherte Whiteboards zwischen Oberfläche und Hauptprozess (app-whiteboards/05, 06): die Datei, die Seite, zu der
 * eines gehört, wohin gespeichert wird und warum etwas nicht ging. Nur Daten; das Format der Datei steht in `file.ts`.
 */
import type { EntryPath } from '../brands'
import { FILE_REASONS } from '../file-problem'
import type { Board } from './board'
import type { WhiteboardView } from './view'

/** So groß darf die Datei eines Whiteboards sein; darin haben auch fremde Knoten Platz (`BOARD_LIMITS`). */
export const WHITEBOARD_BYTES = 10_000_000

/**
 * Die Seite, zu der ein Whiteboard gehört. `view`: womit die App nach einem Neustart dorthin findet; sie fehlt bei
 * einer Seite, die einen Neustart nicht übersteht (etwa ein Terminal) oder außerhalb der Umgebung liegt.
 */
export interface WhiteboardPage {
  title: string
  view?: WhiteboardView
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

/** Eine `.canvas` am Speicherort, die sich nicht als Whiteboard lesen lässt. Es gibt sie, sie ist nicht gelöscht. */
export interface UnreadableWhiteboard {
  path: EntryPath
  name: string
  reason: WhiteboardReason
}

/** Alles am Speicherort, nach Namen. */
export interface WhiteboardList {
  files: ListedWhiteboard[]
  unreadable: UnreadableWhiteboard[]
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
