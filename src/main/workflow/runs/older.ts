/** Die abgelegten Läufe, wie ein Aufrufer sie sieht (checks/07); gelesen werden nur so viele Tage, wie die Seite braucht. */
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import type { viewsSeenBy } from './library-seen'
import type { RunMonitor } from './monitor'

/** Lässt zwischen zwei Tagen anderes zu Wort kommen. */
const pause = () => new Promise<void>((resolve) => setImmediate(resolve))

export const olderSeen =
  (
    { ready, archived }: Pick<RunMonitor, 'ready' | 'archived'>,
    seen: Pick<ReturnType<typeof viewsSeenBy>, 'runs'>
  ): WorkflowRuns['readOlder'] =>
  async ({ after, workflow, limit }) => {
    await ready
    const days = archived.older(after)
    if (!days) return undefined
    const found: WorkflowRun[] = []
    for (const day of days) {
      const runs = day.filter((run) => !workflow || run.definition.id === workflow)
      const view = await seen.runs({ runs: runs.map((run) => ({ run, usage: [] })), background: [] })
      found.push(...view.runs.map(({ run }) => run))
      if (found.length > limit) break
      await pause()
    }
    return { runs: found.slice(0, limit), more: found.length > limit }
  }
