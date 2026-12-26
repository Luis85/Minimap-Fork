/**
 * Freigaben in einem Lauf gibt nur der Mensch (workflow-board/91, E317). Jede Frage, die ein Lauf nicht selbst beantwortet,
 * ist eine: ein Schritt für einen Menschen, die Abnahme eines Auftrags, die Bestätigung vor Git, einem Dienst außerhalb oder
 * einer Rücknahme. Auch „erledigt“ an einem ungeklärten Schritt ließe den Lauf weitergehen, als wäre sie erteilt; dorthin
 * kommt eine wartende Frage schon durch Abzweigen. Rein.
 */
import type { RunControl } from '../contract/workflow-runs'
import type { WorkflowRun } from './journal'
import type { WorkflowNode } from './model'
import { serviceAction } from './service'

/**
 * Fragt der Schritt nie nach einer Freigabe? Nur einfache Dienste. Ein aufgerufener Workflow kann selbst eine enthalten; was
 * hier niemand kennt, zählt als Frage.
 */
function asksNobody(node: WorkflowNode | undefined): boolean {
  const action = node?.kind === 'service' ? serviceAction(node) : undefined
  return action !== undefined && action.kind !== 'workflow' && !action.compensates
}

/** Erteilte dieser Eingriff an `run` eine Freigabe? */
export function grantsApproval(input: RunControl, run: WorkflowRun): boolean {
  if (input.kind === 'answer') return true
  if (input.kind !== 'reconcile' || input.outcome !== 'completed') return false
  const step = run.checkpoints.at(-1)?.state.pending.find((one) => one.invocationId === input.invocationId)
  return step?.status === 'unknown' && !asksNobody(run.definition.nodes.find(({ id }) => id === step.nodeId))
}
