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
import type { AbsolutePath } from '../../../shared/brands'
import type { Caller } from '../../../shared/agent-api/caller'
import { runRefusal } from '../../../shared/workflows/run-refusal'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { callerScope, type OperationHandler, type StreamHandler } from '../gate'

export interface WorkflowRunHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowRuns'>>
}

export function workflowRunHandlers({ services }: WorkflowRunHandlerParts) {
  type Asked = { caller: Caller; scope: { environment: AbsolutePath } }
  const ask = <T>({ caller, scope: { environment } }: Asked, run: (runs: WorkflowRuns) => Promise<T>) =>
    services.use('workflowRuns', { caller, environment }, run)
  /** Ein Strom des Dienstes, der ihn hält, bis der Aufruf endet. */
  async function follow<Stream>(
    { caller, signal, scope: { environment } }: Asked & { signal: AbortSignal },
    pick: (runs: WorkflowRuns) => Stream
  ) {
    const runs = services.until(signal, 'workflowRuns', { caller, environment })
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
