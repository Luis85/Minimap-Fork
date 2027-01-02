/**
 * Das Urteil eines Menschen in einem Lauf (checks/16), am Fenster oder an einem gekoppelten Gerät. Es beantwortet nur eine
 * offene Frage nach einem Urteil; jede andere Freigabe im Lauf bleibt beim Fenster (E317). Kein Agent kommt hier durch.
 */
import { isOwner } from '../../../shared/agent-api/caller'
import { verdictAnswer } from '../../../shared/workflows/decision'
import type { ServiceViewer } from '../../ports/environment-services'
import type { WorkflowRuns } from '../../ports/workflow-runs'

export function judging(
  caller: ServiceViewer,
  read: WorkflowRuns['readRuns'],
  control: WorkflowRuns['control']
): WorkflowRuns['judge'] {
  return async ({ runId, passed, evidence }) => {
    if (!isOwner(caller) && caller.kind !== 'device') return { reason: 'denied' }
    const one = (await read(runId)).runs.find(({ run }) => run.runId === runId)
    const answer = one && verdictAnswer(one.run, passed, evidence)
    return answer ? control({ kind: 'answer', runId, ...answer }) : { reason: 'stale' }
  }
}
