/**
 * Anwendungsfall „Die Workflows eines Projekts lesen“ (workflow-board/73): die Bibliothek unter `.minimap/workflows/`,
 * ihre Entwürfe und Fassungen, ein Workflow als Text und sein Zustand als Skill. Keine Operation schreibt, und jede läuft
 * ohne Fenster. Meint ein Grund die Datei aus der Eingabe, sagt es seine Einzelheit (`WORKFLOW_FILE_FIELD`). Rein.
 */
import * as v from 'valibot'
import {
  exportRequest,
  importSummary,
  transferText,
  workflowDocument,
  workflowFileName,
  workflowKey,
  workflowListing
} from '../../contract/workflows'
import { skillRemovable, skillRequest, skillTargetStatus } from '../../contract/workflow-skills'
import { defineOperation } from '../define-operation'

/** Der JSON-Pointer auf `file`: Nicht die Bibliothek, sondern die genannte Datei ging nicht. */
export const WORKFLOW_FILE_FIELD = '/file'

const read = { useCase: 'read-the-workflows', access: 'see', effect: 'read', needsApp: true } as const

/** Warum die Bibliothek selbst nicht lesbar ist; fehlt ihr Ordner, ist sie leer. */
/** Gründe einer Datei, die hier anders heißen: `denied` sagt im Katalog, dass ein Recht des Laufs fehlt. */
export const WORKFLOW_FILE_REASONS = { 'no-permission': 'denied', 'file-locked': 'locked' } as const

const folderReasons = {
  missing: 'absent',
  'not-a-file': 'other',
  'no-permission': 'other',
  'file-locked': 'other',
  failed: 'other'
} as const
/** Warum eine Fassung mit ihren Teilprozessen nicht gilt. */
const versionReasons = { ...folderReasons, binding: 'other', invalid: 'other' } as const
const fileReasons = {
  ...versionReasons,
  changed: 'conflict',
  'too-large': 'other',
  'not-text': 'other',
  xml: 'other',
  unsupported: 'other',
  integrity: 'other'
} as const

const UNREADABLE =
  'not-a-file, no-permission, file-locked (another program holds it), failed: the library is not readable. ' +
  'outside-scope: it is not inside this environment. '
const FILE_WORDS =
  'missing: no such file. xml, unsupported, invalid: not a workflow Minimap can read. integrity: a published ' +
  'version whose text was changed. binding: a workflow it calls is not there in that version. too-large, not-text, ' +
  `not-a-file, no-permission, file-locked, failed: not readable. "detail.path" is "${WORKFLOW_FILE_FIELD}" if it is this file. `

export const workflowsList = defineOperation({
  ...read,
  id: 'workflows.list',
  input: v.strictObject({}),
  output: workflowListing,
  reasons: folderReasons,
  description:
    'The workflows of this environment (.minimap/workflows): drafts and published versions, each with its file, id, ' +
    'name, revision and trigger. A row with "version" is published and never changes. "problems" names files that are ' +
    `not readable, with the reason. ${UNREADABLE}`
})

export const workflowsOpen = defineOperation({
  ...read,
  id: 'workflows.open',
  input: v.strictObject({ file: workflowFileName }),
  output: workflowDocument,
  reasons: fileReasons,
  description:
    'One workflow with its whole definition: steps, lanes, flows and settings. "file" is a file name from ' +
    `workflows.list, a draft or a published version; "revision" names this state of the file. ${FILE_WORDS}` +
    'changed: the file changed while reading.',
  example: { file: 'Review.bpmn' }
})

export const workflowsVersion = defineOperation({
  ...read,
  id: 'workflows.version',
  input: v.strictObject({ id: workflowKey, version: workflowKey }),
  output: workflowDocument,
  reasons: versionReasons,
  description:
    'One published version of a workflow with its whole definition, by "id" and "version" from workflows.list. ' +
    'binding: no such version, more than one, or a workflow it calls is not there. invalid: archived, or it cannot ' +
    `start. ${UNREADABLE}`,
  example: { id: 'review', version: '1' }
})

export const workflowsInspect = defineOperation({
  ...read,
  id: 'workflows.inspect',
  input: v.strictObject({ text: transferText }),
  output: importSummary,
  reasons: { invalid: 'other', xml: 'other', 'too-large': 'other', sensitive: 'other' },
  description:
    'Checks the text of a workflow before an import (BPMN XML or a Minimap package) and names what it needs: agents, ' +
    'skills, files, secrets by name, and the workflows it calls. Writes nothing. xml: not readable as XML. invalid: ' +
    'not a workflow Minimap can take over. too-large: over the limit. sensitive: it contains a password, token or key.'
})

export const workflowsExportFile = defineOperation({
  ...read,
  id: 'workflows.export-file',
  input: v.strictObject(exportRequest.entries),
  output: v.strictObject({ text: v.string() }),
  reasons: { ...fileReasons, sensitive: 'other' },
  description:
    'A workflow as text: "xml" (standard BPMN), "package" (for another Minimap project, with the workflows it calls) ' +
    'or "markdown" (documentation). It answers with the text and saves no file. "file" and "revision" come from ' +
    'workflows.list; "personal" marks a package for the own use only. changed: the file has another revision by now. ' +
    `sensitive: it contains a password, token or key. ${FILE_WORDS}`,
  example: { file: 'Review.bpmn', revision: 'a1b2c3', personal: false, format: 'markdown' }
})

export const workflowsSkillState = defineOperation({
  ...read,
  id: 'workflows.skill-state',
  input: skillRequest,
  output: v.strictObject({
    /** Der Name des Skills; `null`, wenn es diese Fassung nicht veröffentlicht gibt. */
    name: v.nullable(v.string()),
    targets: v.array(skillTargetStatus),
    /** Nur ohne veröffentlichte Fassung: die Ordner dieses Workflows, die noch im Projekt liegen. */
    removable: v.array(skillRemovable)
  }),
  reasons: {},
  description:
    'Where a published workflow stands as a skill in .claude/skills and .agents/skills: per folder missing, current, ' +
    'outdated, modified (edited by hand) or foreign, with the diff that writing it would make. Writes nothing. ' +
    '"language" is that of the skill, by default the one of the app. "name" is null if there is no such published ' +
    'version; "removable" then names its folders that are still there.',
  example: { id: 'review', version: '1' }
})
