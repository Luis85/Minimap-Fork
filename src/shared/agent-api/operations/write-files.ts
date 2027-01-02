/** Dateien ändern und lokale Fassungen eines Dokuments verwalten (dateien/94). */
import * as v from 'valibot'
import { PREVIEW_IMAGE_BYTES } from '../../explorer'
import {
  deletePaths,
  deleteOutcomes,
  saveFields,
  diagramExportFields,
  MAX_DRAWING_PARTS
} from '../../file-write-schemas'
import { historyFields, historyReply } from '../../markdown-history'
import { reviewChange, reviewSaved } from '../../review-notes'
import { filledPath } from '../../util/value-schemas'
import { wholeRecord } from '../../util/whole-record'
import { CREDENTIAL_WORDS, defineOperation } from '../define-operation'

const write = { useCase: 'write-files', access: 'control', effect: 'write', needsApp: true } as const
const location =
  ' Paths are relative to your environment. outside-scope: the path leads outside it. ' + CREDENTIAL_WORDS
const reasons = { changed: 'conflict', failed: 'other' } as const
const fileReasons = { ...reasons, exists: 'conflict', missing: 'absent', invalid: 'other' } as const

export const filesDelete = defineOperation({
  ...write,
  id: 'files.delete',
  destructive: true,
  idempotent: false,
  input: v.strictObject({ paths: deletePaths, permanent: v.optional(v.boolean(), false) }),
  output: deleteOutcomes,
  reasons: {},
  description:
    'Move files or folders to the system trash without prompting. Only permanent deletes outright. Returns one outcome per path, in order.' +
    location
})

// Die letzte Vierergruppe kann ein oder zwei Füllzeichen haben. Auch deren Bytes zählen beim Limit nicht mit.
const data = v.pipe(
  v.string(),
  v.nonEmpty(),
  v.maxLength(4 * Math.ceil(PREVIEW_IMAGE_BYTES / 3)),
  v.regex(/^[a-zA-Z0-9+/]+={0,2}$/),
  v.check((value) => {
    const padding = value.endsWith('==') ? 2 : value.endsWith('=') ? 1 : 0
    return value.length % 4 === 0 && (value.length / 4) * 3 - padding <= PREVIEW_IMAGE_BYTES
  })
)
const drawingPart = v.union([
  v.null(),
  v.string(),
  v.strictObject({ tag: v.string(), attributes: wholeRecord(v.string(), v.string()) })
])
const stored = v.object({ path: v.string() })

export const filesExportDiagram = defineOperation({
  ...write,
  id: 'files.export-diagram',
  idempotent: false,
  // Die CLI liest die Felder des äußeren Objekts, die Variante prüft die Kombination je Format.
  input: v.pipe(
    v.strictObject({
      path: v.string(),
      name: v.string(),
      format: v.picklist(['svg', 'png']),
      parts: v.optional(v.unknown()),
      data: v.optional(v.string())
    }),
    v.variant('format', [
      v.strictObject({
        ...diagramExportFields,
        format: v.literal('svg'),
        parts: v.pipe(v.array(drawingPart), v.maxLength(MAX_DRAWING_PARTS))
      }),
      v.strictObject({ ...diagramExportFields, format: v.literal('png'), data })
    ])
  ),
  output: stored,
  reasons: fileReasons,
  description:
    'Export a diagram from SVG parts or base64 PNG data next to the document at path. Returns the resulting path.' +
    location
})

export const filesSaveDocumentImage = defineOperation({
  ...write,
  id: 'files.save-document-image',
  idempotent: false,
  input: v.strictObject({ ...diagramExportFields, directory: filledPath, data }),
  output: stored,
  reasons: { ...fileReasons, type: 'other' },
  description: 'Store a base64 image in directory for the document at path. Returns its path.' + location
})

const [create, reanchor, status] = reviewChange.options
const noteFields = v.partial(v.strictObject({ ...create.entries, ...reanchor.entries, ...status.entries }))

export const filesSaveReviewNote = defineOperation({
  ...write,
  id: 'files.save-review-note',
  idempotent: false,
  input: v.pipe(
    v.strictObject({ ...noteFields.entries, action: v.picklist(['create', 'reanchor', 'status']) }),
    reviewChange
  ),
  output: reviewSaved.options[0],
  reasons: { ...fileReasons, 'review-forbidden': 'other' },
  description:
    'Create a review note, move its anchor or set its status. Minimap agents can only set the status to review.' +
    location
})

export const filesSave = defineOperation({
  ...write,
  id: 'files.save',
  input: v.strictObject({ ...saveFields, overwrite: v.optional(v.boolean(), false) }),
  output: v.object({ hash: v.string(), historyFailed: v.exactOptional(v.literal(true)) }),
  reasons,
  description:
    'Save text against the hash from files.read. Use expectedHash null to create a file. changed means the file changed. Only overwrite bypasses this check. historyFailed means the file was saved without a local version.' +
    location
})

const history = {
  ...write,
  output: historyReply.options[0],
  reasons: { missing: 'absent', unavailable: 'other', 'history-full': 'other' }
} as const
const read = { ...history, access: 'see', effect: 'read' } as const

export const filesHistoryList = defineOperation({
  ...read,
  id: 'files.history-list',
  input: v.strictObject(historyFields.list),
  description: 'List local versions of a Markdown document.' + location
})
export const filesHistoryOpen = defineOperation({
  ...read,
  id: 'files.history-open',
  input: v.strictObject(historyFields.open),
  description: 'Read the text of one local version by id.' + location
})
export const filesHistoryCheckpoint = defineOperation({
  ...history,
  id: 'files.history-checkpoint',
  idempotent: false,
  input: v.strictObject(historyFields.checkpoint),
  description: 'Keep a local version for review or handoff with optional references to review notes.' + location
})
export const filesHistoryName = defineOperation({
  ...history,
  id: 'files.history-name',
  idempotent: false,
  input: v.strictObject(historyFields.name),
  description: 'Save the supplied text as a named local version.' + location
})
export const filesHistoryRestore = defineOperation({
  ...history,
  id: 'files.history-restore',
  idempotent: false,
  input: v.strictObject(historyFields.restore),
  description:
    'Keep the current text and return the selected version for editing. This leaves the document on disk unchanged.' +
    location
})
export const filesHistoryRemove = defineOperation({
  ...history,
  id: 'files.history-remove',
  destructive: true,
  input: v.strictObject(historyFields.remove),
  description: 'Permanently remove a local version by id.' + location
})

export const fileWrites = [
  filesDelete,
  filesExportDiagram,
  filesSaveDocumentImage,
  filesSaveReviewNote,
  filesSave,
  filesHistoryList,
  filesHistoryOpen,
  filesHistoryCheckpoint,
  filesHistoryName,
  filesHistoryRestore,
  filesHistoryRemove
] as const
