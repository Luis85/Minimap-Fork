/**
 * Freigaben in einem Lauf gibt nur der Mensch (workflow-board/91, E317). Jede Frage, die ein Lauf nicht selbst beantwortet,
 * ist eine: ein Schritt für einen Menschen, die Abnahme eines Auftrags, die Bestätigung vor Git, einem Dienst außerhalb oder
 * einer Rücknahme. Auch „erledigt“ an einem ungeklärten Schritt ließe den Lauf weitergehen, als wäre sie erteilt, und „gescheitert“ über einen Fehlerweg (`onError`); dorthin
 * kommt eine wartende Frage schon durch Abzweigen. Rein.
 */
import * as v from 'valibot'
import type { RunControl } from '../contract/workflow-runs'
import type { WorkflowRun } from './journal'
import type { WorkflowNode } from './model'
import { serviceAction } from './service'
import { observedWaitSchema } from './triggers'

/**
 * Fragt der Schritt nie nach einer Freigabe? Nur einfache Dienste und das Warten auf Uhr oder Ereignis. Ein aufgerufener
 * Workflow kann selbst eine enthalten, und an geprüften Bedingungen kann ein Label eines Menschen hängen; was hier niemand
 * kennt, zählt als Frage.
 */
function asksNobody(node: WorkflowNode | undefined): boolean {
  if (node?.kind === 'human') return v.is(observedWaitSchema, node.settings?.['wait'])
  const action = node?.kind === 'service' ? serviceAction(node) : undefined
  return action !== undefined && action.kind !== 'workflow' && !action.compensates
}

/** Erteilte dieser Eingriff an `run` eine Freigabe? */
export function grantsApproval(input: RunControl, run: WorkflowRun): boolean {
  if (input.kind === 'answer') return true
  if (input.kind !== 'reconcile') return false
  const step = run.checkpoints.at(-1)?.state.pending.find((one) => one.invocationId === input.invocationId)
  if (step?.status !== 'unknown') return false
  const node = run.definition.nodes.find(({ id }) => id === step.nodeId)
  const goesOn = input.outcome === 'completed' || node?.settings?.['onError'] !== undefined
  return goesOn && !asksNobody(node)
}
