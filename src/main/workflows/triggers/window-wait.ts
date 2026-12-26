/**
 * Ein unbeaufsichtigter Schritt wartet auf seine Umgebung (workflows/74, workflow-board/78): Eine Session startet nie ohne
 * Fenster. Fehlt es, lädt es oder ist die Umgebung zu, bevor etwas gesendet ist, hält der Schritt mit dem Grund `window`;
 * ist wieder da, was er braucht, wiederholt ihn der Takt. Das Journal trägt den Grund, darum gilt das auch nach einem
 * Neustart der App. Einen Schritt, den ein Mensch startete, wiederholt nur der Mensch.
 */
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowNode } from '../../../shared/workflows/model'
import type { WindowConnection } from '../../ports/connection'
import type { createDispatch } from '../monitor/dispatch'
import type { createWorkflowRuns } from '../runs'
import { openPoint } from './open-point'

/** Ob an dem Fenster etwas beginnen kann; ohne eines entscheidet, ob der Auftrag eines braucht. */
export const usable = (page: WindowConnection | undefined) => !page || !(page.isClosed() || page.isLoading())

/** Die Aufträge des Laufs, denen das Fenster fehlte, bevor etwas gesendet war; zwei Zweige können beide warten. */
export function awaitingWindow(run: Pick<WorkflowRun, 'checkpoints'>) {
  const pending = openPoint(run)?.state.pending ?? []
  return pending.filter(({ status, invocationId }) => {
    const held = run.checkpoints.findLast((point) => point.kind === 'blocked' && point.invocationId === invocationId)
    return status === 'failed' && held?.blockedBy === 'window'
  })
}

export function resumeWindow(
  run: WorkflowRun,
  runs: Pick<ReturnType<typeof createWorkflowRuns>, 'apply' | 'get'>,
  accept: ReturnType<typeof createDispatch>['accept'],
  hasPlace: (node: WorkflowNode) => boolean
) {
  const { runId } = run
  if (!run.unattended) return
  for (const { invocationId, nodeId } of awaitingWindow(run)) {
    const node = run.definition.nodes.find(({ id }) => id === nodeId)
    if (!node || !hasPlace(node)) continue
    // Jede Wiederholung schreibt einen Prüfpunkt; die nächste gilt ab ihm.
    const read = runs.get(runId)
    const last = 'reason' in read ? undefined : read.run.checkpoints.at(-1)
    if (!last) return
    const retry = { runId, revision: last.state.revision, invocationId, kind: 'retry', safeToRepeat: true } as const
    accept(runs.apply(retry, last.sequence))
  }
}
