import type { RunControl } from '../../../shared/contract/workflow-runs'
import type { EngineEvent } from '../../../shared/workflows/engine'
import type { createWorkflowRuns } from '../runs'

/** Der Eingriff eines Menschen als Ereignis der Engine; was die Steuerung selbst führt, ist keines. */
export function controlEvent(input: RunControl, revision: number): EngineEvent | undefined {
  const address = { runId: input.runId, revision }
  switch (input.kind) {
    case 'compensate':
      return { ...address, kind: 'compensate', targetId: input.targetId }
    case 'fork':
    case 'restart':
    case 'intercept':
      return undefined
    case 'answer':
      return {
        ...address,
        kind: 'answer',
        invocationId: input.invocationId,
        questionId: input.questionId,
        answer: input.answer
      }
    case 'reconcile':
      return { ...address, kind: 'reconcile', invocationId: input.invocationId, outcome: input.outcome }
    case 'retry':
      return { ...address, kind: 'retry', invocationId: input.invocationId, safeToRepeat: true }
    case 'pause':
    case 'resume':
    case 'stop':
    case 'cancel':
      return { ...address, kind: input.kind }
  }
}

/** Bricht einen Lauf an seinem jüngsten Prüfpunkt ab, wie ein Mensch es täte. */
export const cancelLatest =
  (runs: Pick<ReturnType<typeof createWorkflowRuns>, 'get'>, apply: (input: RunControl, revision: number) => unknown) =>
  (runId: string): void => {
    const current = runs.get(runId)
    const last = 'run' in current ? current.run.checkpoints.at(-1) : undefined
    if (last) apply({ kind: 'cancel', runId, sequence: last.sequence }, last.state.revision)
  }
