/**
 * Vertrag der gespeicherten Whiteboards (app-whiteboards/05, 06): auflisten, öffnen, speichern. Die Umgebung ist die des
 * Fensters und der Speicherort der des Hauptprozesses, nie ein Ordner aus der Anfrage.
 */
import * as v from 'valibot'
import { MAX_WHITEBOARD_NAME } from '../whiteboard/file-name'
import type { Board } from '../whiteboard/board'
import {
  PAGE_LIMITS,
  WHITEBOARD_REASONS,
  type ListedWhiteboard,
  type WhiteboardFile,
  type WhiteboardPage,
  type WhiteboardTarget
} from '../whiteboard/saved'
import { none, request, schemaOf } from './define'
import { storedTab } from './stored-tabs'
import { filledEntry } from './values'

/** Grenzen gegen eine kaputte Seite; wie groß die Datei werden darf, prüft der Hauptprozess (`WHITEBOARD_BYTES`). */
const MAX_ITEMS = 100_000
const MAX_POINTS = 1_000_000
const MAX_TEXT = 1_000_000

const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
const position = v.pipe(v.number(), v.minValue(-1e7), v.maxValue(1e7))
const version = v.pipe(v.string(), v.maxLength(128))

const stroke = v.pipe(
  v.object({
    id,
    tool: v.picklist(['pen', 'arrow']),
    points: v.pipe(v.array(position), v.maxLength(MAX_POINTS), v.readonly()),
    color: v.pipe(v.string(), v.maxLength(20))
  }),
  v.readonly()
)
const note = v.pipe(
  v.object({ id, x: position, y: position, text: v.pipe(v.string(), v.maxLength(MAX_TEXT)) }),
  v.readonly()
)

const board = schemaOf<Board>()(
  v.pipe(
    v.object({
      strokes: v.pipe(v.array(stroke), v.maxLength(MAX_ITEMS), v.readonly()),
      notes: v.pipe(v.array(note), v.maxLength(MAX_ITEMS), v.readonly())
    }),
    v.readonly()
  )
)

const page = schemaOf<WhiteboardPage>()(
  v.object({
    key: v.pipe(v.string(), v.nonEmpty(), v.maxLength(PAGE_LIMITS.key)),
    title: v.pipe(v.string(), v.maxLength(PAGE_LIMITS.title)),
    view: v.exactOptional(storedTab)
  })
)

const file = schemaOf<WhiteboardFile>()(v.object({ path: filledEntry, name: v.string(), version }))
const listed = schemaOf<ListedWhiteboard>()(v.object({ ...file.entries, page: v.exactOptional(page) }))

const target = schemaOf<WhiteboardTarget>()(
  v.variant('kind', [
    v.object({ kind: v.literal('new'), name: v.pipe(v.string(), v.maxLength(MAX_WHITEBOARD_NAME)) }),
    v.object({ kind: v.literal('page'), page }),
    v.object({
      kind: v.literal('file'),
      path: filledEntry,
      version: v.nullable(version),
      page: v.exactOptional(page)
    })
  ])
)

const problem = v.object({ reason: v.picklist(WHITEBOARD_REASONS) })

export const whiteboards = {
  /** Die Whiteboards am Speicherort, nach Namen. Unlesbares und Fremdes fehlt darin. */
  list: request('whiteboards.list', {
    in: none,
    out: v.union([v.object({ files: v.array(listed) }), problem]),
    reads: true
  }),
  /** Ein gespeichertes Whiteboard mit seiner Zeichnung. */
  open: request('whiteboards.open', {
    in: v.object({ path: filledEntry }),
    out: v.union([v.object({ file: listed, board }), problem]),
    reads: true
  }),
  /** Speichert; überschreibt ohne `version: null` nie, was die Oberfläche nicht gelesen hat. */
  save: request('whiteboards.save', { in: v.object({ board, target }), out: v.union([file, problem]) })
}
