/**
 * Anwendungsfall „Anforderungen importieren“ (workflow-board/84): einen Ordner mit Markdown-Anforderungen lesen, zählen,
 * den Plan ansehen und Epics, Features und Tickets daraus anlegen. Jede Operation nennt die Quelle mit vollem Pfad;
 * jeder Aufruf liest sie neu, nur das Fenster rechnet bis zum Import mit dem, was sein Dialog las. Alle laufen ohne Fenster.
 *
 * Eine Quelle außerhalb der Umgebung und ihrer Worktrees öffnet nur der Nutzer am Fenster, aus seinem Ordnerdialog; für
 * jeden anderen ist sie `outside-scope`. Rein.
 */
import * as v from 'valibot'
import { filledPath } from '../../contract/values'
import { mapping as readMapping, previewShape, skippedFile, survey, written } from '../../contract/workflow-import'
import {
  boundedImportFieldsSchema,
  boundedValue,
  MAX_IMPORT_VALUES,
  typeTargetSchema
} from '../../workflow/import/mapping'
import { triageStatuses } from '../../workflow/model'
import { wholeRecord } from '../../util/whole-record'
import { defineOperation } from '../define-operation'

const useCase = 'import-requirements'
const reading = { useCase, access: 'see', effect: 'read', needsApp: true } as const

const fields = v.strictObject(boundedImportFieldsSchema.entries)
/** Streng: Ein falsch geschriebenes Feld oder ein Typ, der still wegfiele, ergäbe einen anderen Import. */
const mapping = v.strictObject({
  fields,
  types: v.pipe(wholeRecord(boundedValue, v.strictObject(typeTargetSchema.entries)), v.maxEntries(MAX_IMPORT_VALUES)),
  statuses: v.pipe(wholeRecord(boundedValue, v.picklist(triageStatuses)), v.maxEntries(MAX_IMPORT_VALUES))
})

/** Warum sich die Quelle nicht öffnen ließ. */
const SOURCE_REASONS = {
  missing: 'absent',
  'not-a-folder': 'other',
  'too-many': 'other',
  'too-large': 'other',
  'no-files': 'other',
  'too-many-values': 'other',
  overlaps: 'other',
  failed: 'other'
} as const
/** Dazu, warum es keinen Plan gab. */
const PLAN_REASONS = {
  ...SOURCE_REASONS,
  'invalid-mapping': 'other',
  'too-many-existing': 'other',
  'existing-unreadable': 'other'
} as const

const SOURCE =
  ' "source" is the full path of the folder, inside your environment or one of its Git worktrees; anywhere else is ' +
  'outside-scope, whether it exists or not. Every call reads the folder again, so the numbers and the import always ' +
  'follow the files as they are now.'
const SOURCE_REFUSED =
  ' missing: no such folder. not-a-folder: it is a file. too-many, too-large: more than 5,000 files or 50 MB. no-files: ' +
  'no Markdown in it. too-many-values: more types or statuses than a mapping takes. overlaps: the folder of the ' +
  'tickets lies in the source or the source in it. failed: it could not be read.'
const PLAN_REFUSED =
  ' invalid-mapping: the mapping cannot be used. too-many-existing, existing-unreadable: the tickets that are there ' +
  'already could not all be read, and without them the import could create something twice.'

const counted = v.object({ survey, mapping: readMapping })
const SAMPLE_FIELDS = {
  ...{ type: 'type', parent: 'parent', status: 'status', title: 'title', description: 'description', order: 'order' },
  sourceId: ['id']
}
const SAMPLE = {
  source: '/work/shop/docs/requirements',
  mapping: { fields: SAMPLE_FIELDS, types: { Feature: { level: 'feature' as const } }, statuses: {} }
}

export const boardOpenImportSource = defineOperation({
  ...reading,
  id: 'board.open-import-source',
  input: v.strictObject({ source: filledPath }),
  output: v.object({ files: v.number(), skipped: v.array(skippedFile), ...counted.entries }),
  reasons: SOURCE_REASONS,
  description:
    'Reads a folder of Markdown requirements (such as an Obsidian vault) to import them as epics, features and tickets. ' +
    'Nothing is written. "survey" counts the types and statuses found in the front matter, "mapping" suggests what each ' +
    'becomes, "skipped" names files that could not be read. Change the mapping, look at board.preview-import, then run ' +
    `board.run-import.${SOURCE}${SOURCE_REFUSED}`,
  example: { source: SAMPLE.source }
})

export const boardSurveyImport = defineOperation({
  ...reading,
  id: 'board.survey-import',
  input: v.strictObject({ source: filledPath, fields }),
  output: counted,
  reasons: SOURCE_REASONS,
  description:
    'Counts the types and statuses of a folder of requirements again, reading them from other front matter fields; ' +
    `"mapping" is the suggestion for them.${SOURCE}${SOURCE_REFUSED}`,
  example: { source: SAMPLE.source, fields: SAMPLE_FIELDS }
})

export const boardPreviewImport = defineOperation({
  ...reading,
  id: 'board.preview-import',
  input: v.strictObject({ source: filledPath, mapping }),
  output: previewShape,
  reasons: PLAN_REASONS,
  description:
    'Shows what an import of requirements with this mapping would create, without writing: the numbers of new epics, ' +
    'features and tickets, and under "counts" and "lists" what is left out or needs a look (first paths only).' +
    `${SOURCE}${SOURCE_REFUSED}${PLAN_REFUSED}`,
  example: SAMPLE
})

const progress = { done: v.number(), total: v.number() }

export const boardRunImport = defineOperation({
  id: 'board.run-import',
  kind: 'stream',
  useCase,
  access: 'control',
  effect: 'write',
  needsApp: true,
  input: v.strictObject({ source: filledPath, mapping }),
  snapshot: v.strictObject(progress),
  change: v.strictObject({
    ...progress,
    result: v.optional(v.strictObject({ ...written.entries, omitted: v.number() }))
  }),
  reasons: { ...PLAN_REASONS, busy: 'other' },
  description:
    'Imports requirements: creates epics, features and tickets in the folder of the tickets. It only creates new files, ' +
    'never changes an existing one or the source, and leaves out what an earlier import created. First how many files it ' +
    'plans, then "done" after each one; the last element carries "result", then the stream ends by itself. "created" ' +
    'names the files, "epics" the ids of new epics, "failed" what did not work and why; "omitted" says how many entries ' +
    'did not fit into the reply. Files that failed do not stop the others. Once it writes, it finishes even if you stop ' +
    `listening. busy: another import is writing to this environment.${SOURCE}${SOURCE_REFUSED}${PLAN_REFUSED}`,
  example: SAMPLE
})
