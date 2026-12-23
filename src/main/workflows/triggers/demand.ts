/**
 * Ob etwas in der Umgebung auf Ereignisse eines Bereichs hört (workflows/71, ADR 0050): eine aktive Aktivierung oder
 * ein Lauf, der auf eines wartet. Ein pausierter Lauf zählt nicht. `undefined`: Die Ablage ist nicht lesbar. Mit `facts` zählt auch ein
 * Lauf, dessen Schritt Bedingungen am Pull Request prüft (workflows/73).
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import { createWorkflowRuns } from '../runs'
import { createActivations } from './storage'
import { factsOf } from '../../../shared/workflows/facts'
import { factTargets } from './facts'
import { checksFacts } from './facts-wait'
import { questionOf } from './wait'

const RESTING: readonly string[] = ['paused', 'stopped', 'cancelled', 'completed']

function waitsOn(run: WorkflowRun, prefix: string, facts: boolean) {
  const state = run.checkpoints.at(-1)?.state
  if (!state || RESTING.includes(state.status)) return false
  if (facts && checksFacts(run)) return true
  return state.pending.some((item) => {
    const wait = questionOf(run, item)?.wait
    return wait?.kind === 'event' && wait.event.startsWith(prefix)
  })
}

export function awaitsEvent(
  data: WorkflowProfile,
  environment: AbsolutePath,
  prefix: string,
  { facts = false } = {}
): boolean | undefined {
  const activations = createActivations(data, environment).read()
  const active = activations?.entries.some(
    ({ status, trigger }) => status === 'active' && trigger.kind === 'event' && trigger.event.startsWith(prefix)
  )
  if (active) return true
  const listed = createWorkflowRuns(data, environment).list()
  if ('reason' in listed) return undefined
  if (listed.runs.some((run) => waitsOn(run, prefix, facts))) return true
  return activations ? false : undefined
}

/** Der Pull Request, dessen Bedingungen ein Lauf gerade prüft. */
function checkedPull(run: WorkflowRun): number[] {
  const last = run.checkpoints.at(-1)
  if (!last || RESTING.includes(last.state.status) || !checksFacts(run)) return []
  return run.definition.nodes.flatMap(({ settings }) => {
    const facts = factsOf(settings?.['completion'])
    return (facts && factTargets(facts, last.state.values)?.pull) ?? []
  })
}

/**
 * Die Pull Requests, auf die noch etwas wartet, auch wenn sie nicht mehr offen sind (workflows/77): ein Vorkommnis nach dem
 * Merge auf die Prüfung ihrer Zuweisung, ein Lauf auf seine Bedingungen. Ohne diese Nummern läse sie niemand mehr.
 */
export function awaitedPulls(data: WorkflowProfile, environment: AbsolutePath): number[] {
  const waiting = createActivations(data, environment)
    .read()
    ?.entries.flatMap(({ status, deferred }) => (status === 'active' ? (deferred ?? []) : []))
  const merged = (waiting ?? []).flatMap(({ pull, closed }) =>
    pull?.mergedInto && !closed ? [Number(pull.number)] : []
  )
  const listed = createWorkflowRuns(data, environment).list()
  return 'reason' in listed ? merged : [...merged, ...listed.runs.flatMap(checkedPull)]
}
