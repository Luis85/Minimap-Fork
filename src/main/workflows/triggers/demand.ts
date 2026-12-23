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

/**
 * Die gemergten Pull Requests, zu denen ein Vorkommnis noch auf die Prüfung ihrer Zuweisung wartet (workflows/77). Sie
 * sind nicht mehr offen; ohne diese Nummern läse sie niemand mehr, und das Vorkommnis bliebe liegen.
 */
export function awaitedMerges(data: WorkflowProfile, environment: AbsolutePath): number[] {
  const waiting = createActivations(data, environment)
    .read()
    ?.entries.flatMap(({ status, deferred }) => (status === 'active' ? (deferred ?? []) : []))
  return (waiting ?? []).flatMap(({ pull, closed }) => (pull?.mergedInto && !closed ? [Number(pull.number)] : []))
}
