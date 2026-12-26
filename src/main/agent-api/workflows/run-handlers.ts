/**
 * Die Handler von „Die Workflow-Läufe lesen“ (workflow-board/88). Gelesen wird über den Dienst `workflowRuns` der
 * Umgebung; ein Strom hält ihn, bis er endet.
 */
import {
  workflowsEffectPlan,
  type workflowsRunBasis,
  type workflowsStartableAgents,
  type workflowsWatchRuns,
  type workflowsWatchStack,
  type workflowsWatchTriggers
} from '../../../shared/agent-api/operations/read-the-workflow-runs'
import { runRefusal } from '../../../shared/workflows/run-refusal'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'
import { askRuns, type RunCall, type WorkflowRunHandlerParts } from './ask-runs'

export function workflowRunHandlers(parts: WorkflowRunHandlerParts) {
  const { ask } = askRuns(parts)
  /** Ein Strom des Dienstes, der ihn hält, bis der Aufruf endet. */
  async function follow<Stream>(
    { caller, signal, scope: { environment } }: RunCall & { signal: AbortSignal },
    pick: (runs: WorkflowRuns) => Stream
  ) {
    const runs = parts.services.until(signal, 'workflowRuns', { caller, environment })
    return 'reason' in runs ? runs : pick(runs)
  }

  const watchRuns: StreamHandler<typeof workflowsWatchRuns> = {
    scope: callerScope,
    open: (call) => follow(call, (runs) => runs.followRuns(call.input.run))
  }
  const watchTriggers: StreamHandler<typeof workflowsWatchTriggers> = {
    scope: callerScope,
    open: (call) => follow(call, (runs) => runs.followTriggers())
  }
  const watchStack: StreamHandler<typeof workflowsWatchStack> = {
    scope: callerScope,
    open: (call) => follow(call, (runs) => runs.followStack())
  }
  const startableAgents: OperationHandler<typeof workflowsStartableAgents> = {
    scope: callerScope,
    run: (call) => ask(call, async (runs) => ({ ok: true, value: { agents: [...runs.agents()] } }))
  }
  const effectPlan: OperationHandler<typeof workflowsEffectPlan> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (runs) => {
        const read = await runs.preview(call.input)
        if ('reason' in read) return { reason: runRefusal(workflowsEffectPlan, read.reason) }
        return { ok: true, value: { plan: read.plan, calls: read.calls ?? [] } }
      })
  }
  const runBasis: OperationHandler<typeof workflowsRunBasis> = {
    scope: callerScope,
    run: ({ input: { runId, head }, ...call }) =>
      ask(call, async (runs) => ({ ok: true, value: { basis: await runs.basis(runId, head) } }))
  }
  return {
    'workflows.watch-runs': watchRuns,
    'workflows.watch-triggers': watchTriggers,
    'workflows.watch-stack': watchStack,
    'workflows.startable-agents': startableAgents,
    'workflows.effect-plan': effectPlan,
    'workflows.run-basis': runBasis
  } as const
}
