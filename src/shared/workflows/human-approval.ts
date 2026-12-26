/**
 * Freigaben in einem Lauf gibt nur der Mensch (workflow-board/91, E317). Jede Frage, die ein Lauf nicht selbst beantwortet,
 * ist eine: ein Schritt für einen Menschen, die Abnahme eines Auftrags, die Bestätigung vor Git, einem Dienst außerhalb oder
 * einer Rücknahme. Auch „erledigt“ an einem ungeklärten Schritt ließe den Lauf weitergehen, als wäre sie erteilt, und „gescheitert“ über einen Fehlerweg (`onError`); dorthin
 * kommt eine wartende Frage schon durch Abzweigen.
 *
 * Hinter einer erteilten Freigabe zweigt darum auch nur der Mensch ab (E319): Der neue Lauf nähme sie mit, und was sie
 * freigab, liefe beliebig oft noch einmal, vielleicht über einem anderen Stand. Rein.
 */
import * as v from 'valibot'
import type { RunControl } from '../contract/workflow-runs'
import type { WorkflowCheckpoint, WorkflowRun } from './journal'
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

/** Geht der Lauf an `node` nach dieser Meldung weiter, als wäre seine Freigabe erteilt? */
const passes = (node: WorkflowNode | undefined, outcome: 'completed' | 'failed' | undefined): boolean =>
  (outcome === 'completed' || node?.settings?.['onError'] !== undefined) && !asksNobody(node)

/** Erteilte dieser Eingriff an `run` eine Freigabe? */
export function grantsApproval(input: RunControl, run: WorkflowRun): boolean {
  if (input.kind === 'answer') return true
  if (input.kind !== 'reconcile') return false
  const step = run.checkpoints.at(-1)?.state.pending.find((one) => one.invocationId === input.invocationId)
  if (step?.status !== 'unknown') return false
  const node = run.definition.nodes.find(({ id }) => id === step.nodeId)
  return passes(node, input.outcome)
}

/** Erteilte dieser Prüfpunkt eine Freigabe? `before`: der Prüfpunkt davor, an dem der Schritt noch wartete. */
function approved(run: WorkflowRun, point: WorkflowCheckpoint, before: WorkflowCheckpoint | undefined): boolean {
  if (point.kind !== 'answer' && point.kind !== 'reconcile') return false
  const step = before?.state.pending.find((one) => one.invocationId === point.invocationId)
  const node = run.definition.nodes.find(({ id }) => id === step?.nodeId)
  if (point.kind === 'reconcile') return passes(node, point.outcome)
  // Eine Uhr oder ein Ereignis beantwortet Minimap selbst; was abgelehnt oder zurückgegeben ist, ist nicht erteilt.
  const observed = node?.kind === 'human' && v.is(observedWaitSchema, node.settings?.['wait'])
  return !observed && (point.decision ?? 'accept') === 'accept'
}

/**
 * Steht der Prüfpunkt `sequence` von `run` hinter einer erteilten Freigabe? Ein abgezweigter Lauf steht dahinter, wenn schon
 * sein Ursprung es tat; ist der nicht mehr zu lesen, gilt es als erteilt.
 */
function behindApproval(
  run: WorkflowRun,
  sequence: number,
  runOf: (runId: string) => WorkflowRun | undefined,
  seen: ReadonlySet<string> = new Set()
): boolean {
  if (seen.has(run.runId)) return true
  const points = run.checkpoints.slice(0, sequence)
  if (points.some((point, index) => approved(run, point, points[index - 1]))) return true
  const { source } = run
  const forked = source?.kind === 'fork' || points.some(({ kind }) => kind === 'fork')
  if (!source || !forked) return false
  const parent = runOf(source.runId)
  return !parent || behindApproval(parent, source.sequence, runOf, new Set([...seen, run.runId]))
}

/** Darf diesen Eingriff nur der Mensch machen, weil er eine Freigabe erteilt oder eine erteilte mitnimmt? */
export function onlyTheHuman(
  input: RunControl,
  run: WorkflowRun,
  runOf: (runId: string) => WorkflowRun | undefined
): boolean {
  if (input.kind !== 'fork') return grantsApproval(input, run)
  return run.checkpoints[input.sequence - 1] !== undefined && behindApproval(run, input.sequence, runOf)
}
