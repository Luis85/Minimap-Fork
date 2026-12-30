/**
 * Was von neuen Vorkommnissen einer Aktivierung zählt, bevor es in ihre Schlange kommt (`deferred.ts`): seine Werte für die
 * Eingaben, und an einem Pull Request, ob er diesem Konto gehört (workflows/74, 77).
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { EngineValues } from '../../../shared/workflows/engine'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { Trigger } from '../../../shared/workflows/triggers'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import { inputs } from '../monitor/inputs'
import { assignmentOf } from './admission'
import { deferredOf, type Deferred } from './deferred'
import { valuesOf } from './event-inputs'
import type { Update } from './events'
import type { FactSources } from './facts-wait'
import { opensPull } from './own-pull'

interface Parts extends Pick<FactSources, 'facts'> {
  environment: AbsolutePath
  secret: (values: EngineValues) => boolean
  now(): number
}

/** Ein Commit, der wieder der neueste ist, etwa nach einem Force-Push zurück. */
const PUSHED = 'pull-requests.commit-pushed'

/**
 * Ob dieser Workflow genau diesen Commit schon hatte: „geöffnet“ und „bereit“ kommen oft zusammen (checks/05). Wird er
 * wieder der neueste, zählt ein abgebrochener Lauf nicht: Ihn kann ein Commit dazwischen überholt haben.
 */
function checked(
  { number, commit }: PullOrigin,
  { id, version }: WorkflowDefinition,
  all: readonly WorkflowRun[],
  again: boolean
) {
  return (
    !!commit &&
    all.some(
      ({ definition, pull, checkpoints }) =>
        definition.id === id &&
        definition.version === version &&
        pull?.number === number &&
        pull.commit === commit &&
        !(again && checkpoints.at(-1)?.state.status === 'cancelled')
    )
  )
}

export function createCollector({ facts, environment, secret, now }: Parts) {
  /** Das Vorkommnis an einem Pull Request, wenn es zählt; `closed`, sobald sein Merge gelesen ist. */
  function assigned(
    item: Deferred,
    pull: PullOrigin,
    definition: WorkflowDefinition,
    all: readonly WorkflowRun[],
    again: boolean
  ) {
    if (opensPull(definition, all, pull) || checked(pull, definition, all, again)) return undefined
    const assignment = assignmentOf(pull, facts?.(), environment, now())
    if (assignment === 'drop') return undefined
    return assignment === 'start' && pull.mergedInto ? { ...item, closed: true as const } : item
  }

  /**
   * Die Vorkommnisse mit ihren Werten; ohne passende Daten oder mit einem Geheimnis darin startet nichts, und am
   * eigenen Pull Request des Autopiloten auch nicht.
   */
  return function collected(
    events: Update['events'],
    trigger: Trigger,
    definition: WorkflowDefinition,
    all: readonly WorkflowRun[]
  ): Deferred[] | { paused: 'event-inputs' | 'sensitive' } {
    const items: Deferred[] = []
    for (const event of events) {
      const values = valuesOf(definition, event.signal)
      const fields = values && inputs(definition, values)
      if (!fields) return { paused: 'event-inputs' }
      if (secret(fields)) return { paused: 'sensitive' }
      const item = deferredOf(event, values, now(), trigger)
      const kept = item.pull ? assigned(item, item.pull, definition, all, event.signal?.name === PUSHED) : item
      if (kept) items.push(kept)
    }
    return items
  }
}
