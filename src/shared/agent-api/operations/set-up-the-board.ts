/**
 * Anwendungsfall „Das Board einrichten“ (workflow-board/81): seine Konfiguration, die Session-Vorlagen des Projekts und
 * ob Minimap den Prüfverlauf führt. Alle laufen ohne Fenster; wer folgt, erfährt jede Änderung aus `board.watch-config`
 * und `board.watch-templates`.
 *
 * Vorlagen im Profil wirken in jedem Ordner (A11). Sie haben eigene Operationen, die nur der Mensch auslöst; keine andere
 * Eingabe nennt einen Ort. Rein.
 */
import * as v from 'valibot'
import { boardConfig } from '../../contract/workflow-board'
import { seedEntries, templateContent, templateId } from '../../contract/workflow-templates'
import { reviewHistory } from '../../workflow/review-history'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS } from './work-with-the-board'

const change = { useCase: 'set-up-the-board', access: 'control', effect: 'write', needsApp: true } as const
const forTheHuman = { ...change, callers: 'human' } as const

const revision = v.pipe(v.string(), v.maxLength(128))
const WRITE_FAILED = { 'write-failed': BOARD_REASONS['write-failed'] } as const
/** Wo die Konfiguration jetzt liegt und ihr Stand; nie sie selbst, sie steht im Strom. */
const stored = v.strictObject({ source: v.picklist(['repo', 'local']), revision: v.string() })

export const boardSetReviewHistory = defineOperation({
  ...change,
  id: 'board.set-review-history',
  destructive: true,
  input: v.strictObject({ enabled: v.boolean() }),
  output: reviewHistory,
  reasons: { unavailable: 'other', 'not-deleted': 'other' },
  description:
    'Switches on or off whether Minimap records what the review of tickets finds over time (board.review-history). ' +
    'Switching it off deletes what was recorded for good; ask the human first. unavailable: it could not be saved. ' +
    'not-deleted: recording is off, but the old entries could not be deleted yet.',
  example: { enabled: true }
})

export const boardSaveConfig = defineOperation({
  ...change,
  id: 'board.save-config',
  // Streng, damit ein falsch geschriebenes Feld nicht still fehlt und die alte Einstellung verloren geht.
  input: v.strictObject({ config: v.strictObject(boardConfig.entries), revision }),
  output: stored,
  reasons: { 'revision-changed': COMMON_REASONS['revision-changed'], 'root-invalid': 'other', ...WRITE_FAILED },
  description:
    'Saves the configuration of the workflow board: folder of the tickets, columns, epics, priorities and prompts. Read ' +
    'it with board.watch-config, change what you need and send the whole "config" with that "revision". It goes where it ' +
    'came from: to .minimap/workflow.json ("repo"), or only to the settings of Minimap for this environment ("local"). ' +
    'The reply says where it is and its new revision. revision-changed: someone changed it, nothing was written; read ' +
    'it again. root-invalid: the folder of the tickets cannot be used; board.check-root says why. outside-scope: that ' +
    'folder leads out of the environment. If "root" was empty when you read it, leave it empty; it stays. ' +
    'write-failed: it could not be saved; "file" in "detail" says why.'
})

export const boardStoreConfigInRepo = defineOperation({
  ...change,
  id: 'board.store-config-in-repo',
  input: v.strictObject({}),
  output: stored,
  reasons: { 'config-exists': 'other', ...WRITE_FAILED },
  description:
    'Writes the local configuration of the workflow board to .minimap/workflow.json, so that it applies to everyone ' +
    'who works on the project. config-exists: the file exists already and stays as it is. outside-scope: it would lead ' +
    'out of the environment, or the folder of the tickets is not visible to you. write-failed: the file could not be ' +
    'written; "file" in "detail" says why.'
})

const EXAMPLE = { name: 'Review', description: '', entries: ['ticket' as const], defaults: [] }
const saveTemplate = {
  input: v.strictObject({ id: templateId, template: templateContent, revision: v.optional(revision) }),
  output: v.strictObject({ id: v.string(), revision: v.string() }),
  reasons: { 'name-taken': 'other', 'revision-changed': COMMON_REASONS['revision-changed'], ...WRITE_FAILED } as const,
  example: {
    id: 'review',
    template: { ...EXAMPLE, prompt: 'Review {{file}}.' }
  }
}
const deleteTemplate = {
  destructive: true,
  input: v.strictObject({ id: templateId, revision }),
  output: v.strictObject({ id: v.string() }),
  reasons: { ...COMMON_REASONS, ...WRITE_FAILED },
  example: { id: 'review', revision: '9f86d081884c7d65' }
} as const
const seedTemplates = {
  input: v.strictObject({}),
  output: v.strictObject({ entries: seedEntries }),
  reasons: {}
} as const

const SAVING =
  ' "id" is the file name without .md. "revision" is its "hash" from board.watch-templates; leave it out for a new one, ' +
  'an existing file is never replaced without it. name-taken: no revision was given, but the file exists. revision-changed: ' +
  'someone changed or deleted it; read the templates again. outside-scope: the place leads out of its folder or is not ' +
  'a regular file. write-failed: the file could not be written and is as it was; "file" in "detail" says why.'
const DELETING =
  ' for good. "revision" is its "hash" from board.watch-templates. not-found: no such file. revision-changed: someone ' +
  'changed it, it stays. outside-scope: the place leads out of its folder or is not a regular file. write-failed: it ' +
  'could not be deleted; "file" in "detail" says why.'
const SEEDING =
  ' Existing files stay. "entries" says for each template whether it was created or skipped and why; one that fails ' +
  'does not stop the others.'
const HUMAN = 'For the human only, in the Minimap window: '

export const boardSaveTemplate = defineOperation({
  ...change,
  ...saveTemplate,
  id: 'board.save-template',
  description:
    'Creates or changes a session template of the project, a file in .minimap/templates/ that the start of an agent ' +
    `session offers.${SAVING}`
})

export const boardDeleteTemplate = defineOperation({
  ...change,
  ...deleteTemplate,
  id: 'board.delete-template',
  description: `Deletes a session template of the project (.minimap/templates/)${DELETING}`
})

export const boardSeedTemplates = defineOperation({
  ...change,
  ...seedTemplates,
  id: 'board.seed-templates',
  description: `Creates the built-in session templates as files in .minimap/templates/; board.plan-templates shows what it would do.${SEEDING}`
})

export const boardSaveLocalTemplate = defineOperation({
  ...forTheHuman,
  ...saveTemplate,
  id: 'board.save-local-template',
  description: `${HUMAN}creates or changes a session template in Minimap's own folder, which every environment offers.${SAVING}`
})

export const boardDeleteLocalTemplate = defineOperation({
  ...forTheHuman,
  ...deleteTemplate,
  id: 'board.delete-local-template',
  description: `${HUMAN}deletes a session template from Minimap's own folder${DELETING}`
})

export const boardSeedLocalTemplates = defineOperation({
  ...forTheHuman,
  ...seedTemplates,
  id: 'board.seed-local-templates',
  description: `${HUMAN}creates the built-in session templates as files in Minimap's own folder.${SEEDING}`
})
