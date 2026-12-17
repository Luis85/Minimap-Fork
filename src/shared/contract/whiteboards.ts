/**
 * Vertrag für die Whiteboard-Bibliothek (whiteboards/06): zwei getrennte
 * Speicherbereiche. „Projekt“ liegt in der Umgebung des Fensters (Boards als
 * `*.canvas` irgendwo im Projekt, neue unter `.minimap/whiteboards/`, geteilte
 * Metadaten in `.minimap/whiteboards/index.json`), „Persönlich“ im Profil der App.
 * Pfade gelten relativ zur Wurzel des Bereichs. Anheftungen und Reihenfolge
 * liegen in beiden Bereichen nur im Profil.
 */
import * as v from 'valibot'
import type { FileProblem } from '../file-problem'
import type { CanvasState } from '../canvas/model'
import { canvas, canvasFilePreview, canvasSaveResult, canvasState, MAX_CANVAS_FILES } from './canvas'
import { event, message, request, schemaOf } from './define'
import { fileProblemFields, filledEntry, MAX_PATH, path as nodePath } from './values'

/** Die Speicherbereiche, in der Reihenfolge des Umschalters; der Einstieg startet im Projekt. */
export const WHITEBOARD_SCOPES = ['project', 'personal'] as const

/** Ein Speicherbereich der Whiteboards: `project` (Umgebung, über Git geteilt) oder `personal` (Profil). */
export type WhiteboardScope = (typeof WHITEBOARD_SCOPES)[number]

/** So lang darf ein Name eines Boards, einer Gruppe oder einer Vorlage sein. */
const MAX_WHITEBOARD_NAME = 200

const whiteboardScope = v.picklist(WHITEBOARD_SCOPES)
const id = v.pipe(v.string(), v.maxLength(MAX_PATH))
const name = v.pipe(v.string(), v.maxLength(MAX_WHITEBOARD_NAME))

/**
 * Ein Board des Bereichs. `id` ist stabil: aus dem Index, sonst der Pfad beim
 * ersten Fund (ein Board ohne Metadaten steht nicht im Index). `path` relativ
 * zur Wurzel des Bereichs, `name` der Dateiname ohne `.canvas`.
 */
interface WhiteboardSummary {
  id: string
  path: string
  name: string
  archived: boolean
  group?: string | undefined
}

/** Eine Gruppe; `parent` fehlt auf der obersten Ebene. */
export interface WhiteboardGroup {
  id: string
  name: string
  parent?: string | undefined
}

/** Eine Vorlage des Bereichs (Projektvorlagen werden geteilt). */
export interface WhiteboardTemplate {
  id: string
  name: string
  path: string
}

/** Persönliche Priorisierung einer Ansicht: angeheftete Boards und die manuelle Reihenfolge, je als IDs. */
export interface WhiteboardView {
  pinned: string[]
  order: string[]
}

/**
 * Die Bibliothek eines Bereichs. `views` je Ansicht (`all`, `ungrouped` oder
 * eine Gruppen-ID), immer aus dem Profil, nie aus dem Projektindex.
 * `truncated`: Die Suche nach Boards hat an ihrer Grenze aufgehört.
 */
export interface WhiteboardLibrary {
  scope: WhiteboardScope
  boards: WhiteboardSummary[]
  groups: WhiteboardGroup[]
  templates: WhiteboardTemplate[]
  views: Record<string, WhiteboardView>
  truncated: boolean
}

/** Nach dem Anlegen: das neue Board, oder warum nicht (`exists` bei gleichem Namen im selben Bereich). */
export type WhiteboardCreateResult = { board: WhiteboardSummary } | FileProblem

/** Der Stand eines im Editor offenen Boards, vom Wächter des Fensters (whiteboard-canvas/01). */
export interface WhiteboardUpdate {
  scope: WhiteboardScope
  path: string
  state: CanvasState
}

/** Nach einer Änderung der Metadaten: erledigt, oder warum nicht. Nie in einem anderen Bereich. */
export type WhiteboardMetaResult = { ok: true } | FileProblem

const summary = schemaOf<WhiteboardSummary>()(
  v.object({ id, path: v.string(), name, archived: v.boolean(), group: v.optional(id) })
)
const ids = v.array(id)
const library = schemaOf<WhiteboardLibrary>()(
  v.object({
    scope: whiteboardScope,
    boards: v.array(summary),
    groups: v.array(v.object({ id, name, parent: v.optional(id) })),
    templates: v.array(v.object({ id, name, path: v.string() })),
    views: v.record(v.string(), v.object({ pinned: ids, order: ids })),
    truncated: v.boolean()
  })
)
const problem = v.object(fileProblemFields)
const createResult = schemaOf<WhiteboardCreateResult>()(v.union([v.object({ board: summary }), problem]))
const metaResult = schemaOf<WhiteboardMetaResult>()(v.union([v.object({ ok: v.literal(true) }), problem]))
const update = schemaOf<WhiteboardUpdate>()(v.object({ scope: whiteboardScope, path: v.string(), state: canvasState }))

export const whiteboards = {
  /** Boards, Gruppen, Vorlagen und die persönliche Priorisierung eines Bereichs. Schreibt nichts. */
  library: request('whiteboards.library', { in: v.object({ scope: whiteboardScope }), out: library, reads: true }),
  /** Der Inhalt eines Boards im Bereich `scope`. */
  read: request('whiteboards.read', {
    in: v.object({ scope: whiteboardScope, path: filledEntry }),
    out: canvasState,
    reads: true
  }),
  /**
   * Schreibt ein Board, wenn es im Bereich `scope` noch den Stand `baseHash`
   * hat. Ein Ziel außerhalb der Wurzel des Bereichs oder ohne `.canvas` weist
   * es ab; scheitert das Schreiben, bleibt das Ziel, wie es ist.
   */
  save: request('whiteboards.save', {
    in: v.object({ ...canvas.save.input.entries, scope: whiteboardScope, path: filledEntry }),
    out: canvasSaveResult
  }),
  /** Legt ein leeres Board an: im Projekt unter `.minimap/whiteboards/`, persönlich im Profil. */
  create: request('whiteboards.create', {
    in: v.object({ scope: whiteboardScope, name: v.pipe(name, v.nonEmpty()) }),
    out: createResult
  }),
  /** Setzt das Archiv-Kennzeichen eines Boards im Index seines Bereichs. */
  setArchived: request('whiteboards.set-archived', {
    in: v.object({ scope: whiteboardScope, id, path: filledEntry, archived: v.boolean() }),
    out: metaResult
  }),
  /**
   * Das Board, das der Editor dieses Fensters zeigt, ohne `path` keines. Sein
   * Inhalt kommt über `update`, danach bei jeder Änderung (whiteboard-canvas/01).
   */
  show: message('whiteboards.show', {
    in: v.object({ scope: whiteboardScope, path: v.optional(filledEntry) }),
    reads: true
  }),
  update: event('whiteboards.update', update),
  /**
   * Die Dateiknoten im Ausschnitt des offenen Boards, Pfade wie im Knoten (whiteboard-canvas/04).
   * Sie gelten ab der Umgebung des Fensters, im Projekt ab dem Vault des Boards. Ersetzt die bisherigen.
   */
  watchFiles: message('whiteboards.watch-files', {
    in: v.object({
      scope: whiteboardScope,
      path: filledEntry,
      files: v.pipe(v.array(nodePath), v.maxLength(MAX_CANVAS_FILES))
    }),
    reads: true
  }),
  /** Der neue Stand von Dateiknoten des offenen Boards, wie `canvas.files`: zuerst alle, danach je Datei. */
  files: event(
    'whiteboards.files',
    v.object({ scope: whiteboardScope, path: v.string(), files: v.record(v.string(), canvasFilePreview) })
  )
}
