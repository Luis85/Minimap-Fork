/**
 * Die Handler von „Entscheiden, was Workflows dürfen“ (workflow-board/89). Geschrieben wird über den Dienst `workflowRuns`
 * der Umgebung; wer sie rufen darf, entscheidet allein das Tor (`callers: 'human'`).
 */
import {
  workflowsActivate,
  workflowsGrant,
  workflowsRevoke,
  workflowsSaveSecret
} from '../../../shared/agent-api/operations/decide-what-workflows-may-do'
import type { Caller } from '../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../shared/brands'
import type { RunReason } from '../../../shared/contract/workflow-runs'
import { runRefusal } from '../../../shared/workflows/run-refusal'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { callerScope, type OperationHandler } from '../gate'
import type { WorkflowRunHandlerParts } from './run-handlers'

type Answer = { ok: true } | { reason: RunReason }

export function workflowRightsHandlers({ services }: WorkflowRunHandlerParts) {
  const ask = <T>(
    { caller, scope: { environment } }: { caller: Caller; scope: { environment: AbsolutePath } },
    run: (runs: WorkflowRuns) => Promise<T>
  ) => services.use('workflowRuns', { caller, environment }, run)
  /** Ein leerer Wert oder der Grund in den Worten der Operation. */
  const done = <Reason extends string>(
    operation: { readonly reasons: Readonly<Record<Reason, unknown>> },
    answer: Answer
  ) => ('reason' in answer ? { reason: runRefusal(operation, answer.reason) } : { ok: true as const, value: {} })

  const grant: OperationHandler<typeof workflowsGrant> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (runs) => {
        const answer = await runs.grant(call.input.right)
        if ('reason' in answer) return { reason: runRefusal(workflowsGrant, answer.reason) }
        return { ok: true, value: answer.runId === undefined ? {} : { runId: answer.runId } }
      })
  }
  const revoke: OperationHandler<typeof workflowsRevoke> = {
    scope: callerScope,
    run: (call) => ask(call, async (runs) => done(workflowsRevoke, await runs.revoke(call.input.file)))
  }
  const saveSecret: OperationHandler<typeof workflowsSaveSecret> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (runs) => done(workflowsSaveSecret, await runs.saveSecret(call.input.name, call.input.value)))
  }
  const activate: OperationHandler<typeof workflowsActivate> = {
    scope: callerScope,
    run: (call) => ask(call, async (runs) => done(workflowsActivate, await runs.activate(call.input)))
  }
  return {
    'workflows.grant': grant,
    'workflows.revoke': revoke,
    'workflows.save-secret': saveSecret,
    'workflows.activate': activate
  } as const
}
