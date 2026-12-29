/**
 * Anwendungsfall „Einen Workflow als Skill schreiben“ (workflow-board/87, ADR 0028, ADR 0035): `workflows.skill-write`
 * schreibt den Skill-Ordner einer Fassung, `workflows.skill-rename` zieht ihn unter den neuen Namen um,
 * `workflows.skill-remove` löscht ihn. Alle drei löst nur der Mensch am Fenster aus, nach dem Diff aus
 * `workflows.skill-state`: Ein Skill ist eine Projektdatei der Agentenwerkzeuge, und kein Agent schreibt sich selbst
 * Anweisungen. Jedes Ziel antwortet für sich, mit `ok` oder einem Grund aus `SKILL_WRITE_REASONS`. Rein.
 */
import * as v from 'valibot'
import { skillCommand, skillRemoval, skillTargetOutcomes } from '../../contract/workflow-skills'
import { defineOperation } from '../define-operation'

/** Was die drei gemeinsam haben. */
const write = {
  useCase: 'write-workflows-as-skills',
  access: 'control',
  effect: 'write',
  needsApp: true,
  callers: 'human',
  // Mit `replace` gehen Änderungen von Hand verloren, beim Schreiben und Umbenennen wie beim Entfernen (E186).
  destructive: true,
  output: v.strictObject({ results: skillTargetOutcomes })
} as const

const FOR_THE_HUMAN = 'For the human only, in the Minimap window: '
const TOKENS =
  ' "token" is the state shown in workflows.skill-state; each target answers for itself: "ok", or a "reason" such as ' +
  'file-changed (the folder has moved on), foreign (the folder does not carry the mark of this workflow and stays as ' +
  'it is) or skill-modified (edited by hand; only with "replace").'
const NOT_PUBLISHED = ' not-published: there is no such published version, nothing was written.'

export const workflowsSkillWrite = defineOperation({
  ...write,
  id: 'workflows.skill-write',
  input: skillCommand,
  reasons: { 'not-published': 'absent' },
  description:
    `${FOR_THE_HUMAN}writes a published workflow as a skill folder into .claude/skills or .agents/skills, all of it or ` +
    `nothing per target.${TOKENS}${NOT_PUBLISHED}`,
  example: { id: 'review', version: '1', replace: false, targets: [{ target: 'claude', token: 'c0ffee' }] }
})

export const workflowsSkillRename = defineOperation({
  ...write,
  id: 'workflows.skill-rename',
  input: skillCommand,
  reasons: { 'not-published': 'absent' },
  description:
    `${FOR_THE_HUMAN}moves the skill folder of a renamed workflow to its new name. name-taken: something else is ` +
    `there already. rename-incomplete: the new folder is complete, the old one could not be deleted.${TOKENS}${NOT_PUBLISHED}`,
  example: { id: 'review', version: '1', replace: false, targets: [{ target: 'claude', token: 'c0ffee' }] }
})

export const workflowsSkillRemove = defineOperation({
  ...write,
  id: 'workflows.skill-remove',
  input: skillRemoval,
  reasons: {},
  description:
    `${FOR_THE_HUMAN}deletes the skill folders of a workflow for good, also without a published version. Here "token" ` +
    `is the "removeToken" of the state.${TOKENS}`,
  example: { id: 'review', replace: false, targets: [{ target: 'claude', folder: 'review', token: 'c0ffee' }] }
})
