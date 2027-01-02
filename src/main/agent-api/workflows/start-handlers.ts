/**
 * Die Handler von „Einen Workflow starten“ (workflow-board/90). Gestartet wird über den Dienst `workflowRuns` der Umgebung,
 * nie mit einem Fenster; er prüft die Rechte und erteilt keine.
 */
import {
  workflowsCatchUp,
  workflowsDeactivate,
  workflowsRepeat,
  workflowsStart,
  workflowsTestService
} from '../../../shared/agent-api/operations/start-a-workflow'
import { callerScope, type OperationHandler } from '../gate'
import { askRuns, done, ran, type WorkflowRunHandlerParts } from './ask-runs'

export function workflowStartHandlers(parts: WorkflowRunHandlerParts) {
  const { ask, askOpen } = askRuns(parts)
  const start: OperationHandler<typeof workflowsStart> = {
    scope: callerScope,
    run: ({ input: { values = {}, worktree: asked, ...plan }, ...call }) =>
      askOpen(call, async (runs) => {
        const elsewhere = asked !== undefined && asked !== call.scope.environment
        const worktree = elsewhere ? runs.worktrees().find((path) => path === asked) : undefined
        if (elsewhere && !worktree) return { reason: 'outside-scope' }
        return ran(workflowsStart, await runs.start({ plan, values, ...(worktree && { worktree }) }))
      })
  }
  const repeat: OperationHandler<typeof workflowsRepeat> = {
    scope: callerScope,
    run: (call) => askOpen(call, async (runs) => ran(workflowsRepeat, await runs.repeat(call.input)))
  }
  const testService: OperationHandler<typeof workflowsTestService> = {
    scope: callerScope,
    run: ({ input: { values = {}, nodeId, runId, confirmed, ...plan }, ...call }) =>
      askOpen(call, async (runs) =>
        ran(workflowsTestService, await runs.testService({ nodeId, runId, confirmed, run: { plan, values } }))
      )
  }
  const deactivate: OperationHandler<typeof workflowsDeactivate> = {
    scope: callerScope,
    run: (call) => ask(call, async (runs) => done(workflowsDeactivate, await runs.deactivate(call.input.file)))
  }
  const catchUp: OperationHandler<typeof workflowsCatchUp> = {
    scope: callerScope,
    run: (call) => askOpen(call, async (runs) => done(workflowsCatchUp, await runs.catchUp(call.input)))
  }
  return {
    'workflows.start': start,
    'workflows.repeat': repeat,
    'workflows.test-service': testService,
    'workflows.deactivate': deactivate,
    'workflows.catch-up': catchUp
  } as const
}
