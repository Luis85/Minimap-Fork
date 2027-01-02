/** Eingaben und Ergebnisse für Dateiänderungen im Fenster und über die Agenten-API. */
import * as v from 'valibot'
import { FILE_REASONS } from './file-problem'
import { filledEntry } from './util/value-schemas'
import { hash } from './file-preview-schemas'
import { PREVIEW_TEXT_BYTES } from './explorer'

/** So viele Einträge löscht ein Aufruf höchstens. */
export const MAX_DELETED = 10_000
export const deletePaths = v.pipe(v.array(filledEntry), v.maxLength(MAX_DELETED))
export const deleteOutcomes = v.array(
  v.variant('result', [
    v.object({ path: v.string(), result: v.literal('deleted') }),
    v.object({ path: v.string(), result: v.literal('gone') }),
    v.object({ path: v.string(), result: v.literal('refused') }),
    v.object({ path: v.string(), result: v.literal('no-trash') }),
    v.object({
      path: v.string(),
      result: v.literal('failed'),
      reason: v.picklist(FILE_REASONS),
      leftAs: v.optional(v.string())
    })
  ])
)

/**
 * Text zum Speichern. Mehr als `PREVIEW_TEXT_BYTES` Bytes schreibt die App
 * nicht; das sagt sie aber selbst mit einem Grund. Erst weit darüber ist die
 * Seite kaputt.
 */
const MAX_SAVE_TEXT = 2 * PREVIEW_TEXT_BYTES

export const saveFields = {
  path: filledEntry,
  text: v.pipe(v.string(), v.maxLength(MAX_SAVE_TEXT)),
  expectedHash: v.nullable(hash)
}
export const diagramExportFields = { path: filledEntry, name: v.pipe(v.string(), v.nonEmpty(), v.maxLength(140)) }
export const MAX_DRAWING_PARTS = 50_000
