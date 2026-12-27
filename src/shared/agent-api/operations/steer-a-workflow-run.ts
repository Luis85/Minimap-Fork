/**
 * Anwendungsfall „Einen Workflow-Lauf steuern“ (workflow-board/91, E116): je Art eine Operation, alle mit `control` und ohne
 * Fenster. Jede nennt den Lauf und den Prüfpunkt, den der Aufrufer sah (`sequence`); ist der Lauf weiter, antwortet sie
 * `conflict`, und nichts ändert sich. Keine erteilt ein Recht: Die Zustimmung für einen Eingreifer gibt `workflows.grant`.
 * Eine Frage des Laufs ist immer eine Freigabe, darum beantwortet sie nur der Mensch (E317, `workflows/human-approval.ts`).
 * Den Lauf danach zeigt der Strom `workflows.watch-runs`. Rein.
 */
import * as v from 'valibot'
import { runKey, runNumber, runReference, runText } from '../../contract/workflow-runs'
import { interceptorIdSchema } from '../../workflows/intercept'
import { defineOperation } from '../define-operation'
import { openEffectReasons, planReasons, steerReasons, ticketReasons } from '../workflow-run-reasons'

/** Was alle gemeinsam haben; ein zweiter gleicher Aufruf trifft auf den neuen Prüfpunkt und ändert nichts. */
const steer = {
  useCase: 'steer-a-workflow-run',
  access: 'control',
  effect: 'write',
  needsApp: true,
  output: v.strictObject({ runId: runKey })
} as const

const only = v.strictObject(runReference)
const { denied } = planReasons

const REFERENCE =
  '"runId" and "sequence", the number of its latest checkpoint, come from workflows.watch-runs; the reply names the run. '
const REFUSED =
  'conflict: the run has moved on, read it again. missing: no such run in this environment. invalid-transition: not ' +
  'possible in the state of the run. After any refusal the run is as it was. '
const RIGHTS = 'It grants nothing: a step without rights holds the run with "denied". '
const EFFECTS =
  'effect-pending: a step of the run, or of one it called, is still working. unsafe-restart: it is not known what a ' +
  'step did; settle that first (workflows.reconcile). '
const TICKET =
  'held, ticket-remote, ticket-unknown: the run would need its ticket again, and somebody works on it here, on another ' +
  'computer, or that is not known yet. '
const example = { runId: '3f0c1d2e-0000-4000-8000-000000000000', sequence: 4 }

export const workflowsPause = defineOperation({
  ...steer,
  id: 'workflows.pause',
  input: only,
  reasons: steerReasons,
  description:
    `Pauses a workflow run: no further step begins until workflows.resume; a step that already works finishes. ${REFERENCE}` +
    REFUSED,
  example
})

export const workflowsResume = defineOperation({
  ...steer,
  id: 'workflows.resume',
  input: only,
  reasons: steerReasons,
  description:
    `Lets a paused workflow run go on, also one that Minimap itself halted for a fastlane. ${REFERENCE}${RIGHTS}${REFUSED}` +
    'unavailable: a session of the halted run cannot be woken right now; waking one needs a Minimap window that shows the project.',
  example
})

export const workflowsStop = defineOperation({
  ...steer,
  id: 'workflows.stop',
  input: only,
  reasons: steerReasons,
  description:
    'Stops a workflow run and the runs it called for good: working steps are asked to end, nothing further begins. A ' +
    `new attempt is workflows.restart. ${REFERENCE}${REFUSED}`,
  example
})

export const workflowsCancel = defineOperation({
  ...steer,
  id: 'workflows.cancel',
  input: only,
  reasons: steerReasons,
  description:
    'Cancels a workflow run and the runs it called for good, like workflows.stop; afterwards the effects of its finished ' +
    `services can be taken back step by step (workflows.compensate). ${REFERENCE}${REFUSED}`,
  example
})

export const workflowsRestart = defineOperation({
  ...steer,
  id: 'workflows.restart',
  input: only,
  reasons: { ...steerReasons, ...openEffectReasons, ...ticketReasons, duplicate: 'conflict' },
  description:
    'Starts a workflow run again from the beginning, as a new run with the same version and values; the reply names the ' +
    `new run, the old one stays. ${REFERENCE}${RIGHTS}${REFUSED}${EFFECTS}${TICKET}duplicate: this run was already ` +
    'restarted.',
  example
})

export const workflowsFork = defineOperation({
  ...steer,
  id: 'workflows.fork',
  idempotent: false,
  input: only,
  reasons: { ...steerReasons, 'unsafe-restart': openEffectReasons['unsafe-restart'], denied },
  description:
    'Branches a new workflow run off any checkpoint of a run ("sequence", also an earlier one); the reply names the new ' +
    'run, the old one goes on unchanged. A step that was working at that point is "unknown" in the new run and has to be ' +
    `settled there (workflows.reconcile). ${RIGHTS}missing: no such run or checkpoint. unsafe-restart: a test run, or a ` +
    'run that had not begun, cannot be forked. denied: an approval was given before this checkpoint, and the new run ' +
    'would take it along; only the human, in the Minimap window, may branch off there. Before the approval you may.',
  example
})

export const workflowsCompensate = defineOperation({
  ...steer,
  id: 'workflows.compensate',
  input: v.strictObject({ ...runReference, targetId: runKey }),
  reasons: { ...steerReasons, ...openEffectReasons },
  description:
    'Takes back the effect of a finished service step in a cancelled workflow run by running the step that compensates ' +
    'it ("targetId", its id in the workflow). It acts outside Minimap, so it may ask for ' +
    `a confirmation first; only the human gives it, in the Minimap window. ${REFERENCE}${RIGHTS}${REFUSED}${EFFECTS}`,
  example: { ...example, targetId: 'undo-release' }
})

export const workflowsAnswer = defineOperation({
  ...steer,
  id: 'workflows.answer',
  callers: 'human',
  input: v.strictObject({ ...runReference, invocationId: runNumber, questionId: runText, answer: runText }),
  reasons: { ...steerReasons, denied },
  description:
    'Answers the question a step of a workflow run waits with; the run then goes on. "invocationId" and "questionId" come ' +
    `from the pending step in workflows.watch-runs. ${REFERENCE}${REFUSED}stale: the step does not ask this question any ` +
    'more. denied: nobody may answer it by hand, because Minimap checks the condition itself. sensitive: the answer ' +
    'contains a secret stored for workflows on this computer.',
  example: { ...example, invocationId: 2, questionId: 'approve', answer: 'accept' }
})

export const workflowsRetry = defineOperation({
  ...steer,
  id: 'workflows.retry',
  input: v.strictObject({ ...runReference, invocationId: runNumber }),
  reasons: { ...steerReasons, ...ticketReasons, 'unsafe-restart': openEffectReasons['unsafe-restart'] },
  description:
    'Runs a failed or refused step of a workflow run again ("invocationId" of the pending step), also one held with a ' +
    `reason such as "window". ${REFERENCE}${RIGHTS}${REFUSED}stale: no such pending step. unsafe-restart: the step did ` +
    `not fail, or the run is paused. ${TICKET}`,
  example: { ...example, invocationId: 2 }
})

export const workflowsReconcile = defineOperation({
  ...steer,
  id: 'workflows.reconcile',
  input: v.strictObject({ ...runReference, invocationId: runNumber, outcome: v.picklist(['completed', 'failed']) }),
  reasons: { ...steerReasons, ...openEffectReasons, denied },
  description:
    'Settles a step of a workflow run whose result is unknown, for example after Minimap was closed: "completed" lets ' +
    'the run go on as if it had finished, "failed" as if it had not. Look first what the step really did. ' +
    `${REFERENCE}${REFUSED}${EFFECTS}stale: this step is not unknown. denied: only the decision it waits for can ` +
    'complete it, that decision was a refusal (Minimap then ends the step as rejected by itself), or it may need an approval (a question to the human, a prompt, a call of another workflow, a confirmed effect). Then only the human, in the Minimap window, may say "completed", or "failed" where the step has a path for errors.',
  example: { ...example, invocationId: 2, outcome: 'completed' }
})

export const workflowsIntercept = defineOperation({
  ...steer,
  id: 'workflows.intercept',
  input: v.strictObject({ ...runReference, skip: v.optional(interceptorIdSchema) }),
  reasons: { ...steerReasons, 'unsafe-restart': openEffectReasons['unsafe-restart'], denied },
  description:
    'Asks the checks before a workflow run or step again, after one of them (an interceptor) failed and held the run. ' +
    '"skip" names the failed one to go on without it; the journal of the run records that. It gives no consent an ' +
    `extension asks for (workflows.grant, human only). ${REFERENCE}${REFUSED}denied: this interceptor did not fail here.`,
  example
})
