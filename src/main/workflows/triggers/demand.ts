/**
 * Ob etwas in der Umgebung auf Ereignisse eines Bereichs hört (workflows/71, ADR 0050): eine aktive Aktivierung oder
 * ein Lauf, der auf eines wartet. Ein pausierter Lauf zählt nicht. `undefined`: Die Ablage ist nicht lesbar.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import { createWorkflowRuns } from '../runs'
import { createActivations } from './storage'
import { questionOf } from './wait'

const RESTING: readonly string[] = ['paused', 'stopped', 'cancelled', 'completed']

function waitsOn(run: WorkflowRun, prefix: string) {
  const state = run.checkpoints.at(-1)?.state
  if (!state || RESTING.includes(state.status)) return false
  return state.pending.some((item) => {
    const wait = questionOf(run, item)?.wait
    return wait?.kind === 'event' && wait.event.startsWith(prefix)
  })
}

export function awaitsEvent(data: WorkflowProfile, environment: AbsolutePath, prefix: string): boolean | undefined {
  const activations = createActivations(data, environment).read()
  const active = activations?.entries.some(
    ({ status, trigger }) => status === 'active' && trigger.kind === 'event' && trigger.event.startsWith(prefix)
  )
  if (active) return true
  const listed = createWorkflowRuns(data, environment).list()
  if ('reason' in listed) return undefined
  if (listed.runs.some((run) => waitsOn(run, prefix))) return true
  return activations ? false : undefined
}
