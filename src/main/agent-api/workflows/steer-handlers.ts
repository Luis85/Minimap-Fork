/**
 * Die Handler von „Einen Workflow-Lauf steuern“ (workflow-board/91). Jeder gibt seine Art an den Dienst `workflowRuns` der
 * Umgebung; ob der Lauf sie jetzt zulässt, entscheidet das Laufjournal.
 */
import {
  workflowsAnswer,
  workflowsCancel,
  workflowsCompensate,
  workflowsFork,
  workflowsIntercept,
  workflowsPause,
  workflowsReconcile,
  workflowsRestart,
  workflowsResume,
  workflowsRetry,
  workflowsStop
} from '../../../shared/agent-api/operations/steer-a-workflow-run'
import { callerScope, type OperationHandler } from '../gate'
import { askRuns, ran, type WorkflowRunHandlerParts } from './ask-runs'

export function workflowSteerHandlers(parts: WorkflowRunHandlerParts) {
  const { ask, askOpen } = askRuns(parts)
  /** Was nur anhält (`ask`), geht auch, wenn die Umgebung nicht offen ist; wonach ein Auftrag beginnen kann, nur sonst. */
  const pause: OperationHandler<typeof workflowsPause> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      ask(call, async (runs) => ran(workflowsPause, await runs.control({ ...input, kind: 'pause' })))
  }
  const resume: OperationHandler<typeof workflowsResume> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsResume, await runs.control({ ...input, kind: 'resume' })))
  }
  const stop: OperationHandler<typeof workflowsStop> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      ask(call, async (runs) => ran(workflowsStop, await runs.control({ ...input, kind: 'stop' })))
  }
  const cancel: OperationHandler<typeof workflowsCancel> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      ask(call, async (runs) => ran(workflowsCancel, await runs.control({ ...input, kind: 'cancel' })))
  }
  const restart: OperationHandler<typeof workflowsRestart> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsRestart, await runs.control({ ...input, kind: 'restart' })))
  }
  const fork: OperationHandler<typeof workflowsFork> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsFork, await runs.control({ ...input, kind: 'fork' })))
  }
  const compensate: OperationHandler<typeof workflowsCompensate> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsCompensate, await runs.control({ ...input, kind: 'compensate' })))
  }
  const answer: OperationHandler<typeof workflowsAnswer> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsAnswer, await runs.control({ ...input, kind: 'answer' })))
  }
  const retry: OperationHandler<typeof workflowsRetry> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsRetry, await runs.control({ ...input, kind: 'retry' })))
  }
  const reconcile: OperationHandler<typeof workflowsReconcile> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsReconcile, await runs.control({ ...input, kind: 'reconcile' })))
  }
  const intercept: OperationHandler<typeof workflowsIntercept> = {
    scope: callerScope,
    run: ({ input, ...call }) =>
      askOpen(call, async (runs) => ran(workflowsIntercept, await runs.control({ ...input, kind: 'intercept' })))
  }
  return {
    'workflows.pause': pause,
    'workflows.resume': resume,
    'workflows.stop': stop,
    'workflows.cancel': cancel,
    'workflows.restart': restart,
    'workflows.fork': fork,
    'workflows.compensate': compensate,
    'workflows.answer': answer,
    'workflows.retry': retry,
    'workflows.reconcile': reconcile,
    'workflows.intercept': intercept
  } as const
}
