/**
 * Die Handler von „Die Workflow-Läufe lesen“ (workflow-board/88). Gelesen wird über den Dienst `workflowRuns` der
 * Umgebung; ein Strom hält ihn, bis er endet.
 */
import {
  workflowsEffectPlan,
  type workflowsListRuns,
  type workflowsListTriggers,
  type workflowsRunBasis,
  type workflowsShowRun,
  type workflowsStartableAgents,
  type workflowsWatchRuns,
  type workflowsWatchStack,
  type workflowsWatchTriggers
} from '../../../shared/agent-api/operations/read-the-workflow-runs'
import { reportRun, summarizeRun } from '../../../shared/workflows/run-report'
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
  const listRuns: OperationHandler<typeof workflowsListRuns> = {
    scope: callerScope,
    run: ({ input: { workflow, after, limit = 20 }, ...call }) =>
      ask(call, async (service) => {
        const { runs, problem } = await service.readRuns()
        if (problem) return { reason: problem }
        const at = after === undefined ? -1 : runs.findIndex(({ run }) => run.runId === after)
        // Ein Lauf, den das Journal nicht mehr nennt, liegt in den Tagesdateien; dort geht es nach ihm weiter.
        const archived = after !== undefined && at < 0
        const found = archived
          ? []
          : runs.slice(at + 1).filter(({ run }) => !workflow || run.definition.id === workflow)
        const left = limit - found.length
        const older =
          left < 0
            ? { runs: [], more: true }
            : await service.readOlder({ workflow, limit: left, ...(archived && { after }) })
        if (!older) return { reason: 'not-found' }
        const rows = [...found.slice(0, limit), ...older.runs.map((run) => ({ run }))]
        const short = rows.map((one) => summarizeRun(one, Date.now())).filter((row) => row !== undefined)
        return { ok: true, value: { runs: short, more: older.more } }
      })
  }
  const showRun: OperationHandler<typeof workflowsShowRun> = {
    scope: callerScope,
    run: ({ input: { run, after }, ...call }) =>
      ask(call, async (service) => {
        const { runs, problem } = await service.readRuns(run)
        if (problem) return { reason: problem }
        const report = runs[0] && reportRun(runs[0], Date.now(), after)
        return report ? { ok: true, value: report } : { reason: 'not-found' }
      })
  }
  const listTriggers: OperationHandler<typeof workflowsListTriggers> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async (service) => {
        const { entries, grantsUnreadable, problem } = await service.readTriggers()
        return problem ? { reason: problem } : { ok: true, value: { entries, grantsUnreadable } }
      })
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
        return { ok: true, value: { plan: read.plan, granted: read.granted ?? false, calls: read.calls ?? [] } }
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
    'workflows.list-runs': listRuns,
    'workflows.show-run': showRun,
    'workflows.list-triggers': listTriggers,
    'workflows.startable-agents': startableAgents,
    'workflows.effect-plan': effectPlan,
    'workflows.run-basis': runBasis
  } as const
}
