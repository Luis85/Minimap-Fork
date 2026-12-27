/**
 * Anwendungsfall „Die Workflow-Läufe lesen“ (workflow-board/88): die Läufe mit Prüfpunkten und Verbrauch, die Auslöser und
 * der Stapel der Autopiloten als Ströme, dazu Wirkungsplan, Belegbasis und die Anbieter, die gerade starten können. Keine
 * Operation startet einen Lauf oder erteilt ein Recht, und jede läuft ohne Fenster. Rein.
 */
import * as v from 'valibot'
import { calledWorkflow, runKey, startableAgent } from '../../contract/workflow-runs'
import { isFullHash } from '../../git/history'
import { basisPair } from '../../workflow/evidence-basis'
import { stackViewSchema } from '../../workflows/autopilots/stack-view'
import { effectPlanSchema } from '../../workflows/effects'
import { runsViewChangeSchema, runsViewSchema, triggersViewSchema } from '../../workflows/runs-view'
import { defineOperation } from '../define-operation'
import { planReasons } from '../workflow-run-reasons'

const read = { useCase: 'read-the-workflow-runs', access: 'see', effect: 'read', needsApp: true } as const
const nothing = v.strictObject({})

const PROBLEM =
  '"problem" says why nothing can be read right now (unavailable, corrupt, sensitive); the lists are empty then. '

export const workflowsWatchRuns = defineOperation({
  ...read,
  id: 'workflows.watch-runs',
  kind: 'stream',
  input: v.strictObject({ run: v.optional(runKey) }),
  snapshot: runsViewSchema,
  change: runsViewChangeSchema,
  reasons: {},
  description:
    'Follows the workflow runs of your environment, with or without a Minimap window. First all runs, newest first, ' +
    'each with its workflow, checkpoints and measured usage, and "background": checks of tickets that wait for their ' +
    'start or may not start. Then one element per change: "runs" carries only new and changed runs in "changed", and ' +
    '"order", the ids of all runs, only if runs came or went; the other fields replace the old ones. ' +
    `${PROBLEM}With "run" (its id) only that run, empty until it exists. reply-too-large: follow one run.`,
  example: { run: '3f0c1d2e-0000-4000-8000-000000000000' }
})

export const workflowsWatchTriggers = defineOperation({
  ...read,
  id: 'workflows.watch-triggers',
  kind: 'stream',
  input: nothing,
  snapshot: triggersViewSchema,
  change: triggersViewSchema,
  reasons: {},
  description:
    'Follows the activated triggers (autopilots) of your environment: workflow, version, status (waiting, active or ' +
    'paused with its reason), how many runs may work in parallel, how many events wait and what was missed. ' +
    '"grantsUnreadable": no grant counts right now, so none of them starts a run. ' +
    `${PROBLEM}First all of them, then all again after each change.`
})

export const workflowsWatchStack = defineOperation({
  ...read,
  id: 'workflows.watch-stack',
  kind: 'stream',
  input: nothing,
  snapshot: stackViewSchema,
  change: stackViewSchema,
  reasons: {},
  description:
    'Follows what the autopilots work on in your environment and what waits, in the order of the stack: pull request ' +
    'or feature, autopilot or ticket, state, step that waits for a human, fastlane. Work in other folders of this ' +
    'computer is not in it. First the whole stack, then the whole stack again after each change.'
})

export const workflowsStartableAgents = defineOperation({
  ...read,
  id: 'workflows.startable-agents',
  input: nothing,
  output: v.strictObject({ agents: v.array(startableAgent) }),
  reasons: {},
  description:
    'Which providers can start an agent step of a workflow right now in this environment; "unattended" marks those ' +
    'that can also start without a human. Starts nothing.'
})

export const workflowsEffectPlan = defineOperation({
  ...read,
  id: 'workflows.effect-plan',
  input: v.strictObject({ id: runKey, version: runKey, file: runKey }),
  output: v.strictObject({ plan: effectPlanSchema, calls: v.array(calledWorkflow) }),
  reasons: planReasons,
  description:
    'What a published version of a workflow would do: the rights each step needs ("permissions"), and the same for ' +
    'every workflow it calls, with "granted": whether the human already allowed that version on this computer. It ' +
    'grants and starts nothing. "id", "version" and "file" come from workflows.list. changed: no such version in this ' +
    'file, or a workflow it calls is not there. denied: assigned to someone else, or a step may not run here. ' +
    'profile: the rights of an agent step cannot be determined. target: a step has no valid target. unavailable: a ' +
    'step cannot run on this computer. sensitive: it contains a password, token or key.',
  example: { id: 'review', version: '1', file: 'Review--1.bpmn' }
})

export const workflowsRunBasis = defineOperation({
  ...read,
  id: 'workflows.run-basis',
  input: v.strictObject({ runId: runKey, head: v.pipe(v.string(), v.check(isFullHash)) }),
  output: v.strictObject({ basis: v.nullable(basisPair) }),
  reasons: {},
  description:
    'Whether the result of a check run still holds for a commit: "basis" compares what the run measured ("original") ' +
    'with the same measurement for "head" (a full commit hash) now ("current"), as hashes. null: not measured in this ' +
    'session of Minimap, or the workflow or its rights changed since.',
  example: { runId: '3f0c1d2e-0000-4000-8000-000000000000', head: '0123456789abcdef0123456789abcdef01234567' }
})
