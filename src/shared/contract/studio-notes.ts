/**
 * Vertrag für die Rückmeldungen des Studios (design-studio/15, S2, S7, S8): ihr
 * Stand im Ordner des Fensters, Anlegen, Ändern, Wiederherstellen und Löschen.
 * Geschrieben wird nur im Hauptprozess, immer gegen den gelesenen Stand.
 */
import * as v from 'valibot'
import { MAX_PAGE_KEYS, MAX_TARGETS, pageRectSchema } from '../browser-marking'
import type { Refused } from '../file-problem'
import { isStudioId } from '../studio/ids'
import { STUDIO_WRITE_REASONS, type StudioWriteReason } from '../studio/model'
import { MAX_COMMENT, NOTE_REVIEWS, type Note, type NotesSnapshot, type NoteTarget } from '../studio/note'
import { STUDIO_SCHEMA_VERSION } from '../studio/prototype-file'
import { event, none, nothing, request, schemaOf } from './define'
import { revision } from './values'

const id = (prefix: 'an' | 'pr') =>
  v.pipe(
    v.string(),
    v.check((value) => isStudioId(prefix, value))
  )
const text = (max: number) => v.pipe(v.string(), v.maxLength(max))
const version = text(200)
const length = v.pipe(v.number(), v.minValue(0), v.maxValue(1_000_000))
const noteRevision = v.pipe(v.number(), v.integer(), v.minValue(1))

const target = schemaOf<NoteTarget>()(
  v.object({
    role: text(64),
    name: text(200),
    testId: v.optional(text(256)),
    htmlId: v.optional(text(256)),
    tag: v.optional(text(64)),
    classes: v.optional(v.pipe(v.array(text(256)), v.maxLength(64))),
    ancestors: v.optional(
      v.pipe(v.array(v.object({ role: text(64), name: text(200), key: v.optional(text(256)) })), v.maxLength(3))
    ),
    path: v.optional(text(500)),
    box: v.optional(pageRectSchema)
  })
)

const noteFields = {
  id: id('an'),
  prototype: id('pr'),
  createdAt: v.pipe(v.string(), v.isoTimestamp()),
  revision: noteRevision,
  route: text(2048),
  viewport: v.object({ width: length, height: length }),
  review: v.picklist(NOTE_REVIEWS),
  targets: v.optional(v.pipe(v.array(target), v.maxLength(MAX_TARGETS))),
  area: v.optional(
    v.object({
      x: pageRectSchema.entries.x,
      y: pageRectSchema.entries.y,
      width: length,
      height: length,
      scrollY: v.optional(length)
    })
  ),
  pageKeys: v.optional(v.pipe(v.array(text(256)), v.maxLength(MAX_PAGE_KEYS))),
  comment: text(MAX_COMMENT)
}
const note = schemaOf<Note>()(v.object(noteFields))

const file = text(200)
const editable = v.object({ kind: v.literal('editable'), file, version, ...noteFields })
const newer = v.object({
  kind: v.literal('newer'),
  file,
  version,
  schemaVersion: v.pipe(v.number(), v.minValue(STUDIO_SCHEMA_VERSION + 1)),
  id: v.optional(text(200)),
  prototype: v.optional(text(200)),
  createdAt: v.optional(text(64)),
  revision: v.optional(v.number()),
  route: v.optional(text(2048)),
  comment: v.optional(text(MAX_COMMENT))
})

const snapshot = schemaOf<NotesSnapshot>()(
  v.object({
    revision,
    notes: v.array(v.variant('kind', [editable, newer])),
    problems: v.array(v.object({ file, reason: v.picklist(['conflicted', 'invalid-format', 'invalid-fields']) }))
  })
)

/**
 * Nach einem Schreibweg: der neue Stand (`version`, `revision`), oder warum
 * nicht. `changed` mit `current`: In der Datei steht inzwischen dieser Stand
 * („Inzwischen geändert · r{n}“); `gone`: Sie fehlt („Inzwischen gelöscht“).
 */
export type NoteWriteResult =
  | { ok: true; version: string; revision: number }
  | { reason: 'changed'; current: { version: string; revision: number; comment: string } }
  | Refused<StudioWriteReason>
const writeResult = schemaOf<NoteWriteResult>()(
  v.union([
    v.object({ ok: v.literal(true), version, revision: noteRevision }),
    v.object({
      reason: v.literal('changed'),
      current: v.object({ version, revision: noteRevision, comment: text(MAX_COMMENT) })
    }),
    v.object({ reason: v.picklist(STUDIO_WRITE_REASONS) })
  ])
)

export const studioNotes = {
  /** Das Fenster zeigt die Rückmeldungen; der Stand kommt über `snapshot`. */
  show: request('studio-notes.show', { in: none, out: nothing, reads: true }),
  snapshot: event('studio-notes.snapshot', snapshot),
  /**
   * Legt eine Rückmeldung an. Die ID entsteht einmal mit dem Entwurf; ein
   * zweiter Aufruf mit ihr bekommt `exists` (S7). Zeit und Revision setzt der Hauptprozess.
   */
  create: request('studio-notes.create', {
    in: v.object({
      id: id('an'),
      prototype: id('pr'),
      route: noteFields.route,
      viewport: noteFields.viewport,
      targets: noteFields.targets,
      area: noteFields.area,
      pageKeys: noteFields.pageKeys,
      comment: text(MAX_COMMENT)
    }),
    out: writeResult
  }),
  /** Ändert Kommentar oder Review, nur gegen den gelesenen Stand (`version`). */
  change: request('studio-notes.change', {
    in: v.object({
      id: id('an'),
      version,
      comment: v.optional(text(MAX_COMMENT)),
      review: v.optional(v.picklist(NOTE_REVIEWS))
    }),
    out: writeResult
  }),
  /** „Wiederherstellen“: legt eine inzwischen gelöschte Rückmeldung mit derselben ID wieder an. */
  restore: request('studio-notes.restore', { in: note, out: writeResult }),
  /** Löscht die Datei, nur gegen den gelesenen Stand; eine neuere Fassung nie. */
  remove: request('studio-notes.remove', { in: v.object({ id: id('an'), version }), out: writeResult })
}
