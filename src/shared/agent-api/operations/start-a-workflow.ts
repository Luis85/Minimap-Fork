/**
 * Anwendungsfall „Einen Workflow starten“ (workflow-board/90, E116, E123): `workflows.start` startet eine veröffentlichte
 * Fassung, `workflows.repeat` wiederholt die Prüfung eines Tickets, `workflows.test-service` führt einen Dienstschritt zur
 * Probe aus, `workflows.deactivate` pausiert einen Auslöser, `workflows.catch-up` entscheidet über Verpasstes. Keine
 * erteilt ein Recht: Ohne Erteilung (`workflows.grant`, nur der Mensch) kommt `denied`, und nichts beginnt. Jede läuft ohne
 * Fenster; den Lauf danach zeigt der Strom `workflows.watch-runs`. Rein.
 */
import * as v from 'valibot'
import { catchUp, runKey, runValues, versionFields } from '../../contract/workflow-runs'
import { repeatSchema } from '../../workflow/repeat-check'
import { defineOperation } from '../define-operation'
import { planReasons, startReasons } from '../workflow-run-reasons'

const change = { useCase: 'start-a-workflow', access: 'control', effect: 'write', needsApp: true } as const

/** Der Lauf, der jetzt im Journal steht. */
const started = v.strictObject({ runId: runKey })
const done = v.strictObject({})
const values = v.optional(runValues)

const RUNS_ON =
  'The run goes on after the reply: read it with workflows.show-run or follow it with workflows.watch-runs. A step that needs a Minimap window (a prompt ' +
  'to an agent session) holds the run with "window" as long as there is none. '
const PLAN_REASONS =
  'changed: no such version in this file, or a workflow it calls is not there. profile, target, unavailable, ' +
  'sensitive: as in workflows.effect-plan. '

export const workflowsStart = defineOperation({
  ...change,
  id: 'workflows.start',
  idempotent: false,
  input: v.strictObject({ ...versionFields, values, worktree: v.optional(runKey) }),
  output: started,
  reasons: startReasons,
  description:
    'Starts a run of a published version of a workflow ("id", "version", "file" from workflows.list) with the values ' +
    'of its start fields, and answers with the id of the run. It grants nothing: denied means that the human has not ' +
    'allowed this version, or one it calls, on this computer; then nothing starts, and workflows.request-grant asks the ' +
    'human for it. "worktree", the full path of a worktree of your environment, makes its steps work there; ' +
    `outside-scope: it is not one. ${RUNS_ON}${PLAN_REASONS}` +
    'inputs: a value is missing or does not fit its field. corrupt: the journal of the runs cannot be read.',
  example: { id: 'review', version: '1', file: 'Review--1.bpmn', values: { 'start.branch': 'main' } }
})

export const workflowsRepeat = defineOperation({
  ...change,
  id: 'workflows.repeat',
  idempotent: false,
  input: repeatSchema,
  output: started,
  reasons: startReasons,
  description:
    'Runs the check workflow of a ticket in the review column again: "path" and "hash" (the revision) of the ticket, ' +
    '"index" of the criterion whose plan names the workflow, "head", the full hash of the checked commit, and "id" and ' +
    '"version" of the workflow. If exactly this check is still running, it answers with that run and starts no second ' +
    `one. ${RUNS_ON}changed: ticket, plan, commit or workflow are not the ones named any more. denied: the human has not ` +
    'allowed this version; ask with workflows.request-grant. inputs: the workflow needs values nobody gives.'
})

export const workflowsTestService = defineOperation({
  ...change,
  id: 'workflows.test-service',
  input: v.strictObject({
    ...versionFields,
    nodeId: runKey,
    /** Unter dieser Kennung hat ein Mensch den Probelauf erlaubt (`workflows.grant` nennt sie). */
    runId: runKey,
    values,
    /** Pflicht, weil der Schritt nach außen wirkt (E116). */
    confirmed: v.literal(true)
  }),
  output: started,
  reasons: { ...startReasons, exists: 'conflict' },
  description:
    'Runs one service step ("nodeId") of a published version as a test, without the steps around it. The step really ' +
    'acts outside Minimap (a command, a request), so "confirmed" must be true. A test runs only under the id the human ' +
    'allowed it for ("runId"), once: denied means nobody allowed this step under this id. exists: this test was ' +
    `already started. ${PLAN_REASONS}inputs: a value is missing, or the step does not take it. invalid-definition: ` +
    'this step cannot run alone.'
})

export const workflowsDeactivate = defineOperation({
  ...change,
  id: 'workflows.deactivate',
  input: v.strictObject({ file: runKey }),
  output: done,
  reasons: { unavailable: 'other' },
  description:
    'Switches off the trigger of the published version in "file" ("file" from workflows.watch-triggers): it starts ' +
    'nothing new, and what waits for its start is dropped. Its runs go on, and its rights stay granted. Only the human ' +
    'can switch it on again. If it is not on, nothing changes. unavailable: the triggers cannot be read or written.',
  example: { file: 'Review--1.bpmn' }
})

export const workflowsCatchUp = defineOperation({
  ...change,
  id: 'workflows.catch-up',
  input: v.strictObject(catchUp.entries),
  output: done,
  reasons: {
    ...{ unavailable: planReasons.unavailable, changed: planReasons.changed, conflict: 'conflict' }
  },
  description:
    'Decides what happens to the times a schedule missed, for a trigger with the status "waiting" in ' +
    'workflows.watch-triggers: "latest" starts one run for the last, "bounded" as many as the workflow allows, "skip" ' +
    'none. "file" and "next" come from its entry. conflict: nothing waits for this decision, or somebody made it. ' +
    'changed: the trigger may not start any more (its rights, version or assignment) and is paused; its entry names ' +
    'the reason. unavailable: something cannot be read right now, try again.'
})
