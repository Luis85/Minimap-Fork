/** Abgelegte Läufe, wie der Monitor sie zeigt (checks/07): einer mit seinem Verbrauch, die Liste ohne ihn. */
import type { MonitoredRun } from '../../../shared/contract/workflow-runs'
import type { createWorkflowPolicy } from '../policy'
import type { createWorkflowRuns } from '../runs'

export const archivedRuns = (
  runs: Pick<ReturnType<typeof createWorkflowRuns>, 'get' | 'older'>,
  policy: Pick<ReturnType<typeof createWorkflowPolicy>, 'usage'>
) => ({
  older: runs.older,
  one(runId: string): MonitoredRun | undefined {
    const found = runs.get(runId)
    const usage = policy.usage(runId)
    return 'reason' in found || 'reason' in usage ? undefined : { run: found.run, usage: usage.entries }
  }
})
