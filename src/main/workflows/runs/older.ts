/**
 * Die Läufe aus den Tagesdateien (checks/07), Tag für Tag, der zuletzt beendete zuerst. Was noch oder wieder im Journal
 * steht, gehört nicht dazu, und ein Lauf mit einem Geheimnis fehlt.
 */
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowProfile } from '../../ports/workflow-profile'

interface OlderParts {
  data: Pick<WorkflowProfile, 'archive'>
  environment: string
  /** Die Kennungen der Läufe im Journal. */
  current(): ReadonlySet<string>
  hidden(run: WorkflowRun): boolean
}

/** Mit `after` nur, was nach diesem abgelegten Lauf kommt; `undefined`, wenn er nicht abgelegt ist. */
export function olderRuns({ data, environment, current, hidden }: OlderParts) {
  function* from(days: readonly string[], after: string | undefined): Generator<WorkflowRun[]> {
    const here = current()
    for (const [index, day] of days.entries()) {
      const runs = data.archive?.read(environment, day) ?? []
      const start = index === 0 && after !== undefined ? runs.findIndex(({ runId }) => runId === after) + 1 : 0
      yield runs.slice(start).filter((run) => !here.has(run.runId) && !hidden(run))
    }
  }
  return (after?: string): Iterable<WorkflowRun[]> | undefined => {
    const days = data.archive?.days(environment) ?? []
    if (after === undefined) return from(days, after)
    const first = days.findIndex((day) => data.archive?.holds(environment, day, after))
    return first < 0 ? undefined : from(days.slice(first), after)
  }
}
