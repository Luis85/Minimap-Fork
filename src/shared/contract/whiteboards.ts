/**
 * Vertrag der gespeicherten Whiteboards (app-whiteboards/05, 06): auflisten, öffnen, speichern. Die Umgebung ist die des
 * Fensters. Neue Dateien legt der Hauptprozess an seinem Speicherort an; `open` und `save` mit `path` erreichen jede
 * `.canvas` der Umgebung, denn ein schon geöffnetes Whiteboard bleibt in seiner Datei, auch wenn der Speicherort wechselt.
 */
import * as v from 'valibot'
import { MAX_WHITEBOARD_NAME } from '../whiteboard/file-name'
import type { Board } from '../whiteboard/board'
import {
  WHITEBOARD_REASONS,
  type ListedWhiteboard,
  type UnreadableWhiteboard,
  type WhiteboardFile,
  type WhiteboardPage,
  type WhiteboardTarget
} from '../whiteboard/saved'
import { boardSchema, pageSchema } from '../whiteboard/schema'
import { none, request, schemaOf } from './define'
import { filledEntry } from './values'

const version = v.pipe(v.string(), v.maxLength(128))
const board = schemaOf<Board>()(boardSchema)
const page = schemaOf<WhiteboardPage>()(pageSchema)
const reason = v.picklist(WHITEBOARD_REASONS)

const file = schemaOf<WhiteboardFile>()(v.object({ path: filledEntry, name: v.string(), version }))
const listed = schemaOf<ListedWhiteboard>()(v.object({ ...file.entries, page: v.exactOptional(page) }))
const unreadable = schemaOf<UnreadableWhiteboard>()(v.object({ path: filledEntry, name: v.string(), reason }))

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

const problem = v.object({ reason })

export const whiteboards = {
  /** Die Whiteboards am Speicherort, nach Namen; was sich nicht lesen lässt, steht mit seinem Grund daneben. */
  list: request('whiteboards.list', {
    in: none,
    out: v.union([v.object({ files: v.array(listed), unreadable: v.array(unreadable) }), problem]),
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
