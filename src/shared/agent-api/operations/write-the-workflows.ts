/**
 * Anwendungsfall „Die Workflows eines Projekts schreiben“ (workflow-board/85): Entwürfe unter `.minimap/workflows/`
 * anlegen, ändern und löschen, eine Fassung veröffentlichen und einen Text als Entwurf übernehmen. Jede läuft ohne Fenster
 * und schreibt nur über den gelesenen Stand; eine veröffentlichte Fassung ändert keine. Gestartet wird nichts, und keine
 * erteilt Rechte: Was ein Workflow darf, gibt der Mensch frei.
 *
 * Die Antwort nennt Datei, Stand, Kennung und Fassung, nie das Dokument; das liest `workflows.open`. Rein.
 */
import * as v from 'valibot'
import { importMappings, transferText, workflowInput, workflowFileName, workflowKey } from '../../contract/workflows'
import { defineOperation } from '../define-operation'
import { WORKFLOW_FILE_FIELD } from './read-the-workflows'

/** Der JSON-Pointer auf `next`: Nicht die Quelle, sondern die neue Datei ging nicht. */
export const WORKFLOW_NEXT_FIELD = '/next'

const write = { useCase: 'write-the-workflows', access: 'control', effect: 'write', needsApp: true } as const

/** Warum sich die Datei nicht lesen oder schreiben ließ. */
const fileReasons = {
  missing: 'absent',
  changed: 'conflict',
  exists: 'conflict',
  'not-a-file': 'other',
  'too-large': 'other',
  'not-text': 'other',
  xml: 'other',
  unsupported: 'other',
  integrity: 'other',
  invalid: 'other',
  binding: 'other',
  immutable: 'other',
  'write-failed': 'other'
} as const

const file = workflowFileName
const base = { file, revision: workflowKey }
/** Was der nächste Schritt braucht: `revision` ist der neue Stand der Datei. */
const saved = v.strictObject({
  file: v.string(),
  revision: v.string(),
  id: v.string(),
  version: v.optional(v.string())
})

const FILE = ' "file" and "revision" come from workflows.list.'
const REASONS =
  ' missing: no such file. changed: the file has another revision by now, nothing was written; read it again. exists: ' +
  'there is one already, it stays. immutable: a published version never changes. xml, unsupported, invalid: not a ' +
  'workflow Minimap can use. integrity: a published version whose text was changed. binding: a workflow it calls is not ' +
  'there in that version. too-large, not-text, not-a-file: such a file does not fit. outside-scope: the name leads out ' +
  'of the library. write-failed: a file could not be read or written; "file" in "detail" says why. "detail.path" is ' +
  `"${WORKFLOW_FILE_FIELD}" or "${WORKFLOW_NEXT_FIELD}" if the reason is about that file.`
const SAMPLE = { file: 'Review.bpmn', revision: 'a1b2c3' }

export const workflowsCreate = defineOperation({
  ...write,
  id: 'workflows.create',
  input: v.strictObject({ file, definition: workflowInput }),
  output: saved,
  reasons: fileReasons,
  description:
    'Creates a workflow as a draft in .minimap/workflows. "file" is a new file name ending in .bpmn, "definition" its ' +
    'steps, lanes, flows and settings as in workflows.open, without "version". A workflow id has at most one draft. ' +
    `Nothing runs: publish it, then a human allows what it may do.${REASONS}`,
  example: { file: 'Review.bpmn', definition: { id: 'review', name: 'Review', nodes: [], lanes: [], flows: [] } }
})

export const workflowsSave = defineOperation({
  ...write,
  id: 'workflows.save',
  input: v.strictObject({ ...base, definition: workflowInput }),
  output: saved,
  reasons: fileReasons,
  description:
    'Saves a draft: the whole "definition", as read with workflows.open and changed. Its id stays; anything you leave ' +
    `out is gone.${FILE}${REASONS}`,
  example: { ...SAMPLE, definition: { id: 'review', name: 'Review', nodes: [], lanes: [], flows: [] } }
})

const copying = { ...base, next: file, id: workflowKey }

export const workflowsCopy = defineOperation({
  ...write,
  id: 'workflows.copy',
  input: v.strictObject(copying),
  output: saved,
  reasons: fileReasons,
  description:
    'Copies a draft or a published version to a new draft: file "next", workflow id "id". The original stays as it is.' +
    `${FILE}${REASONS}`,
  example: { ...SAMPLE, next: 'Review 2.bpmn', id: 'review-2' }
})

export const workflowsRename = defineOperation({
  ...write,
  id: 'workflows.rename',
  input: v.strictObject({ ...base, next: file }),
  output: saved,
  reasons: fileReasons,
  description:
    'Gives the file of a draft a new name, "next"; id and name of the workflow stay. If the old file cannot be removed, ' +
    `both exist and "detail.file.left" names the new one.${FILE}${REASONS}`,
  example: { ...SAMPLE, next: 'Code review.bpmn' }
})

export const workflowsArchive = defineOperation({
  ...write,
  id: 'workflows.archive',
  input: v.strictObject({ ...base, archived: v.boolean() }),
  output: saved,
  reasons: fileReasons,
  description: `Archives a draft ("archived": true) or brings it back (false). An archived draft cannot be published.${FILE}${REASONS}`,
  example: { ...SAMPLE, archived: true }
})

export const workflowsRemove = defineOperation({
  ...write,
  id: 'workflows.remove',
  destructive: true,
  input: v.strictObject(base),
  output: v.strictObject({ file: v.string() }),
  reasons: { ...fileReasons, referenced: 'other', 'library-unreadable': 'other' },
  description:
    'Deletes a draft for good; its published versions stay. referenced: another workflow calls it. library-unreadable: ' +
    `some workflow file is not readable and could call it.${FILE}${REASONS}`,
  example: SAMPLE
})

export const workflowsPublish = defineOperation({
  ...write,
  id: 'workflows.publish',
  input: v.strictObject({ ...base, version: workflowKey }),
  output: saved,
  reasons: { ...fileReasons, archived: 'other' },
  description:
    'Publishes a draft as a new version, a file of its own that never changes; the draft stays for further work. The ' +
    'reply names the file of the version. exists: this workflow has that version already, choose another name. invalid: ' +
    'a check of the workflow fails, or the file is not one. archived: bring the draft back first. Publishing starts ' +
    `nothing and allows nothing.${FILE}${REASONS}`,
  example: { ...SAMPLE, version: '2' }
})

export const workflowsRestore = defineOperation({
  ...write,
  id: 'workflows.restore',
  input: v.strictObject(copying),
  output: saved,
  reasons: fileReasons,
  description:
    'Turns a published version into a new draft: file "next", workflow id "id". "file" is the file of the version; it ' +
    `stays as it is. invalid: the file is a draft.${FILE}${REASONS}`,
  example: { ...SAMPLE, next: 'Review 2.bpmn', id: 'review-2' }
})

export const workflowsImportDraft = defineOperation({
  ...write,
  id: 'workflows.import-draft',
  input: v.strictObject({
    text: transferText,
    file,
    id: workflowKey,
    mappings: importMappings,
    personal: v.optional(v.boolean())
  }),
  output: saved,
  reasons: { ...fileReasons, mapping: 'other', activation: 'other', sensitive: 'other' },
  description:
    'Takes over the text of a workflow (BPMN XML or a Minimap package) as a draft. workflows.inspect names what it needs: ' +
    'give one entry of "mappings" per requirement, "source" as named there and "target" in this project. activation: ' +
    'the package is for personal use; ask the human, then send "personal": true. mapping: a requirement has no or no ' +
    'usable target. sensitive: it contains a password, token or key. invalid: not a workflow Minimap can take over.' +
    REASONS,
  example: { text: '<definitions/>', file: 'Review.bpmn', id: 'review', mappings: [] }
})
