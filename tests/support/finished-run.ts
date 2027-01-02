/** Ein beendeter Lauf ohne Schritte, für Tests, denen es nur auf sein Vorhandensein ankommt (checks/10). */
import type { MonitoredRun } from '../../src/shared/contract/workflow-runs'

export function finishedRun(runId: string, name = 'Beendet', file = 'Beendet.v1.bpmn'): MonitoredRun {
  return {
    usage: [],
    run: {
      runId,
      approved: { id: 'a', version: '1', file, permissions: [] },
      definition: { id: 'a', name, version: '1', nodes: [], lanes: [], flows: [] },
      checkpoints: [
        {
          ...{ sequence: 1, at: 0, kind: 'start', issued: [] },
          state: {
            ...{ runId, revision: 0, workflowId: 'a', sequence: 0, steps: 0, status: 'completed' },
            ...{ limits: { maxSteps: 1, maxParallel: 1 }, values: {}, initial: {} },
            ...{ completed: [], tokens: [], pending: [] }
          }
        }
      ]
    }
  }
}
