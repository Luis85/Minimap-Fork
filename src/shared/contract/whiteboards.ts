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
import { CANVAS_EDIT_BYTES } from '../canvas/model'
import { canvasSaveResult, canvasState } from './canvas'
import { request, schemaOf } from './define'
import { fileProblemFields, filledEntry, MAX_PATH } from './values'

/** Die Speicherbereiche, in der Reihenfolge des Umschalters; der Einstieg startet im Projekt. */
export const WHITEBOARD_SCOPES = ['project', 'personal'] as const

/** Ein Speicherbereich der Whiteboards: `project` (Umgebung, über Git geteilt) oder `personal` (Profil). */
export type WhiteboardScope = (typeof WHITEBOARD_SCOPES)[number]

/** So lang darf ein Name eines Boards, einer Gruppe oder einer Vorlage sein. */
export const MAX_WHITEBOARD_NAME = 200

const whiteboardScope = v.picklist(WHITEBOARD_SCOPES)
const id = v.pipe(v.string(), v.maxLength(MAX_PATH))
const name = v.pipe(v.string(), v.maxLength(MAX_WHITEBOARD_NAME))

/**
 * Ein Board des Bereichs. `id` ist stabil: aus dem Index, sonst der Pfad beim
 * ersten Fund (ein Board ohne Metadaten steht nicht im Index). `path` relativ
 * zur Wurzel des Bereichs, `name` der Dateiname ohne `.canvas`.
 */
export interface WhiteboardSummary {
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
    in: v.object({
      scope: whiteboardScope,
      path: filledEntry,
      baseHash: v.pipe(v.string(), v.maxLength(128)),
      text: v.pipe(v.string(), v.maxLength(CANVAS_EDIT_BYTES)),
      create: v.optional(v.boolean())
    }),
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
  })
}
