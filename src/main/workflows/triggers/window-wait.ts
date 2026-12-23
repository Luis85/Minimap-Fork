/**
 * Ein unbeaufsichtigter Schritt braucht das Fenster der Umgebung (workflows/74): Eine Session startet nie ohne. Fehlt
 * es oder lädt es, bevor etwas gesendet ist, hält der Schritt mit dem Grund `window`; ist es wieder da, wiederholt ihn
 * der Takt. Das Journal trägt den Grund, darum gilt das auch nach einem Neustart der App.
 */
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WindowConnection } from '../../ports/connection'
import type { createDispatch } from '../monitor/dispatch'
import type { createWorkflowRuns } from '../runs'

/** Ohne Angabe eines Fensters entscheidet der Besitz der Umgebung (`owns`). */
export const usable = (page: WindowConnection | undefined) => !page || !(page.isClosed() || page.isLoading())

export function resumeWindow(
  run: WorkflowRun,
  runs: Pick<ReturnType<typeof createWorkflowRuns>, 'apply'>,
  accept: ReturnType<typeof createDispatch>['accept'],
  page: WindowConnection | undefined
) {
  const last = run.checkpoints.at(-1)
  if (!run.unattended || last?.blockedBy !== 'window' || !last.invocationId || !usable(page)) return
  const { state, sequence, invocationId } = last
  const address = { runId: run.runId, revision: state.revision, invocationId }
  const retry = { ...address, kind: 'retry', safeToRepeat: true } as const
  accept(runs.apply(retry, sequence), page)
}
