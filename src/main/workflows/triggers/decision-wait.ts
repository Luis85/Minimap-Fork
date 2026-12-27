/**
 * Ein Workflow-Zweig wartet auf eine benannte Entscheidung der Interaktionsseiten (agent-driven-interactions/22, Q47).
 * Der Schritt ist eine Menschaufgabe mit `wait: { kind: 'decision' }`: Beim Ausführen hält er die Interaktions-ID im
 * Journal fest (die Frage-ID), und nur dieser Zweig wartet; andere Zweige plant die Engine weiter ein. Der Abgleich
 * im Takt des Monitors fragt den Port und antwortet höchstens einmal je wartendem Aufruf, mit der erwarteten
 * Journalfolge: Eine zweite Zustellung, ein zweites Fenster oder ein Neustart finden den Aufruf nicht mehr wartend.
 *
 * Ablehnung, Ablauf, Schließen und eine andere Option lehnen den Schritt ab (`reject`); eigener Text, eine fehlende
 * Interaktion und eine ausstehende Antwort lassen ihn warten. Eine Hand-Antwort und einen Abgleich „erledigt“ von
 * Hand nimmt `monitor.control` nicht an (`manualRelease`). Vor dem Abschluss liest der Ausführer die Freigabe erneut;
 * ohne Port gibt nichts frei. Endete die App zwischen Antwort und Fortsetzung, ist die Fortsetzung ungewiss
 * (`unknown`); der Abgleich hier liest dann die Entscheidung erneut, statt den Schritt zu wiederholen. Steht die Ablehnung
 * schon im Journal (`refused`), gilt sie, ohne noch einmal zu fragen: Der Schritt endet wie ohne Absturz als abgelehnt, nicht
 * als gescheitert, und sein Fehlerweg (`onError`) läuft nicht.
 *
 * Eine Freigabe gilt nur für einen Lauf (E322): Welche Antwort er nutzte, steht im Laufjournal, bevor der Schritt dahinter
 * läuft (`../runs/used-answers.ts`). Ist die Frist der Frage um, kommt keine neue Antwort mehr: Ein Schritt, der noch auf eine
 * wartet, ist dann abgelehnt (E332), mit der Frist als Grund im Journal (`expired`), auch wenn eine Freigabe von vor der
 * Frist da ist, die sein Lauf bis dahin nicht genutzt hat (E334, `overdue`), außer er wartete schon, als sie kam (E357). Was ein
 * Lauf davor genutzt hat, bleibt gültig:
 * für den Schritt, der sie nutzte, auch wenn zur Frage noch eigener Text oder eine neue Fassung kam; für seine weiteren
 * Schritte zur selben Frage, solange sie deren jüngste Antwort ist.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { DECISION_ID, readDecisionQuestion, type DecisionQuestion } from '../../../shared/workflows/decision-question'
import {
  cameWhileWaiting,
  isLapsed,
  unspent,
  type DecisionVerdict
} from '../../../shared/interactions/decision-release'
import { templateReferences } from '../../../shared/workflows/bindings'
import type { RunControl } from '../../../shared/contract/workflow-runs'
import type { UsedAnswer, WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowNode } from '../../../shared/workflows/model'
import { waitSchema, type DecisionWait } from '../../../shared/workflows/triggers'
import type { WorkflowDecisions } from '../../ports/workflow-decisions'
import type { WorkflowExecution, WorkflowExecutor } from '../executor'
import type { createDispatch } from '../monitor/dispatch'
import type { createWorkflowRuns } from '../runs'
import type { Change } from '../runs/storage'
import { usedElsewhere, usedHere } from '../runs/used-answers'
import { hasEnded, openPoint } from './open-point'

const RELEASED = 'released'
const REFUSED = 'refused'

export type DecisionSource = () => WorkflowDecisions | undefined
type Runs = ReturnType<typeof createWorkflowRuns>

function decisionWaitOf(node: WorkflowNode | undefined): DecisionWait | undefined {
  if (node?.kind !== 'human') return undefined
  const parsed = v.safeParse(waitSchema, node.settings?.['wait'])
  return parsed.success && parsed.output.kind === 'decision' ? parsed.output : undefined
}

export function waitsForDecision(node: WorkflowNode) {
  return decisionWaitOf(node) !== undefined
}

const releaseOf = (wait: DecisionWait) => ({
  field: wait.field ?? 'optionId',
  values: wait.approve,
  ...(wait.version !== undefined && { version: wait.version })
})

/** Die feste ID oder genau ein Verweis `{{knoten.feld}}` auf einen Wert des Laufs. */
function interactionIdOf(wait: DecisionWait, run: WorkflowRun): string | undefined {
  const names = templateReferences(wait.interactionId)
  if (names?.length !== 1) return names?.length === 0 ? asId(wait.interactionId) : undefined
  return asId(run.checkpoints.at(-1)?.state.values[names[0] ?? ''])
}

/** Nennt der Schritt seine Interaktion selbst, statt sie aus einem Wert des Laufs zu nehmen? */
const isFixed = (wait: DecisionWait) => !templateReferences(wait.interactionId)?.length

const asId = (value: unknown) => (typeof value === 'string' && DECISION_ID.test(value) ? value : undefined)

/** Das Urteil für diesen Aufruf: Die verbrauchte Antwort, die seine Frage nennt, zählt nicht. */
async function verdictFor(
  port: WorkflowDecisions,
  environment: AbsolutePath,
  asked: DecisionQuestion,
  wait: DecisionWait
) {
  const verdict = await port.verdict(environment, asked.interactionId, releaseOf(wait))
  return unspent(verdict, asked.spent ? [asked.spent] : [])
}

/**
 * Die Frage des Schritts: welche Interaktion, und welche schon gegebene Antwort nicht für ihn zählt. Bei fester ID ist das
 * jede, die beim Fragen galt (auch in einer Schleife), sonst die, die ein anderer Lauf schon genutzt hat (E322). Ist das
 * Journal nicht zu lesen, gilt sie als genutzt.
 */
async function askFor(
  port: WorkflowDecisions,
  { environment, run }: Pick<WorkflowExecution, 'environment' | 'run'>,
  wait: DecisionWait,
  interactionId: string,
  journal: Runs['list']
) {
  const question = { decision: true, interactionId }
  const verdict = await port.verdict(environment, interactionId, releaseOf(wait))
  if (verdict.kind !== 'released') return JSON.stringify(question)
  const { eventId, at } = verdict
  const all = journal()
  const spent = isFixed(wait) || 'reason' in all || usedElsewhere(run.runId, { interactionId, eventId }, all.runs, at)
  return JSON.stringify({ ...question, ...(spent && { spent: eventId }) })
}

/** Der Prüfpunkt, der diesen Aufruf erteilte. */
const issuingOf = (run: WorkflowRun, invocationId: number) =>
  run.checkpoints.find((point) => point.issued.includes(invocationId))

/** Die Fortsetzung: nur mit Freigabe, die beim erneuten Lesen noch gilt. */
async function resumed(
  port: WorkflowDecisions,
  environment: AbsolutePath,
  wait: DecisionWait,
  asked: DecisionQuestion | undefined,
  used: UsedAnswer | undefined
) {
  if (!asked) return false
  // Erneut lesen: Zwischen Abgleich und Ausführung kann eine Korrektur liegen.
  const verdict = await verdictFor(port, environment, asked, wait)
  // Die Frist nimmt einem Lauf nicht, was er schon genutzt hat (E332); eine Ablehnung durch den Menschen schon.
  return isLapsed(verdict) ? used !== undefined : verdict.kind === 'released'
}

/** `journal` liest die Läufe der Umgebung: Aus ihnen folgt, welche Antwort schon genutzt ist. */
export function decisionExecutor(decisions: DecisionSource, journal: Runs['list']): WorkflowExecutor {
  return {
    available: waitsForDecision,
    async execute({ node, run, command, questionId, environment }) {
      const wait = decisionWaitOf(node)
      const port = decisions()
      if (!wait || !port) return { value: { kind: 'reject' } }
      if (command.kind === 'resume') {
        const used = issuingOf(run, command.invocationId)?.usedAnswer
        const asked = readDecisionQuestion(questionId)
        const released = command.answer === RELEASED && (await resumed(port, environment, wait, asked, used))
        return { value: { kind: released ? 'complete' : 'reject' } }
      }
      const interactionId = interactionIdOf(wait, run)
      if (!interactionId) return { value: { kind: 'fail' } }
      const asked = await askFor(port, { environment, run }, wait, interactionId, journal)
      return { value: { kind: 'ask', questionId: asked } }
    }
  }
}

type Pending = WorkflowRun['checkpoints'][number]['state']['pending'][number]

/** Ein ungeklärter Schritt, dessen Ablehnung schon im Journal steht. */
const refusedBefore = (run: WorkflowRun, { status, invocationId }: Pending) =>
  status === 'unknown' && issuingOf(run, invocationId)?.refused === true

/**
 * Eine Hand-Antwort auf einen Entscheidungsschritt oder ein Abgleich „erledigt“ seiner Fortsetzung gäbe den Zweig
 * ohne Entscheidung frei. Ein Abgleich „fehlgeschlagen“ bleibt erlaubt, außer der Lauf ist offen und die Ablehnung steht
 * schon im Journal: Er nähme sonst den Fehlerweg, statt abgelehnt zu enden.
 */
export function manualRelease(input: RunControl, runs: Pick<Runs, 'get'>) {
  if (input.kind === 'answer') return readDecisionQuestion(input.questionId) !== undefined
  if (input.kind !== 'reconcile') return false
  const read = runs.get(input.runId)
  if ('reason' in read) return false
  const pending = read.run.checkpoints.at(-1)?.state.pending.find((p) => p.invocationId === input.invocationId)
  if (input.outcome === 'failed') return !!pending && !hasEnded(read.run) && refusedBefore(read.run, pending)
  return decisionWaitOf(read.run.definition.nodes.find((n) => n.id === pending?.nodeId)) !== undefined
}

/**
 * Was ein Aufruf des Laufs als Entscheidungsschritt fragt: wartend seine eigene Frage, ungewiss (nach einem Absturz
 * zwischen Antwort und Fortsetzung) die Frage aus dem Prüfpunkt, der die Fortsetzung erteilte, samt der Antwort, die der
 * Lauf damit schon genutzt hat.
 */
function gateOf(run: WorkflowRun, pending: Pending) {
  const wait = decisionWaitOf(run.definition.nodes.find((n) => n.id === pending.nodeId))
  const waiting = pending.status === 'waiting'
  const issuing = pending.status === 'unknown' ? issuingOf(run, pending.invocationId) : undefined
  const asked = readDecisionQuestion(waiting ? pending.questionId : issuing?.questionId)
  if (!wait || !asked) return undefined
  const invocationId = waiting ? pending.invocationId : issuing?.invocationId
  const point = run.checkpoints.findLast((one) => one.kind === 'ask' && one.invocationId === invocationId)
  // Nennt die Frage eine verbrauchte Antwort, ist jede andere jünger als sie.
  return {
    wait,
    asked,
    asks: waiting ? point?.at : undefined,
    since: asked.spent ? point?.at : undefined,
    used: issuing?.usedAnswer
  }
}
type Gate = NonNullable<ReturnType<typeof gateOf>>

type Released = Extract<DecisionVerdict, { kind: 'released' }>

type RefusalCause = Extract<DecisionVerdict, { kind: 'refused' }>['cause']

/** Der ungeklärte Schritt ist abgelehnt, wie ihn seine Fortsetzung ohne Absturz abgelehnt hätte. */
const rejection = ({ runId, revision, invocationId }: Pending) =>
  ({ runId, revision, invocationId, kind: 'reject', settles: true }) as const

/**
 * Wartend die Antwort, ungewiss der Abgleich; beides nur mit dem Urteil der Entscheidung. `cause`: warum sie ablehnt.
 * Ungewiss und erst jetzt abgelaufen ist der Schritt gescheitert: Das ältere Journal sagt nicht, ob er freigegeben war.
 */
function stepFor(pending: Pending, cause?: RefusalCause) {
  const { runId, revision, invocationId, questionId } = pending
  const address = { runId, revision, invocationId }
  const expired = cause === 'expired' || undefined
  if (questionId && cause)
    return { ...address, kind: 'answer', questionId, answer: REFUSED, refused: true, expired } as const
  if (cause && !expired) return rejection(pending)
  return questionId
    ? ({ ...address, kind: 'answer', questionId, answer: RELEASED } as const)
    : ({ ...address, kind: 'reconcile', outcome: cause ? 'failed' : 'completed' } as const)
}

/**
 * Gibt den Schritt mit dieser Antwort frei und hält sie im selben Prüfpunkt als genutzt fest; die Ablage nimmt sie nur von
 * einem Lauf an. Hat ein anderer sie schon genutzt, fragt der Schritt neu und wartet auf die nächste (E322); eine
 * ungewisse Fortsetzung bleibt dann ungewiss. Was dieser Lauf schon genutzt hat, bleibt seines, auch nach einem Neustart.
 */
function release(
  run: WorkflowRun,
  pending: Pending,
  gate: Gate,
  { eventId, at = 0 }: Released,
  runs: Runs
): Change | undefined {
  const sequence = run.checkpoints.length
  const usedAnswer: UsedAnswer = gate.used ?? { interactionId: gate.asked.interactionId, eventId }
  if (!gate.used) {
    const all = runs.list()
    if ('reason' in all) return undefined
    if (usedElsewhere(run.runId, usedAnswer, all.runs, Math.max(gate.since ?? 0, at))) {
      const question = JSON.stringify({ ...gate.asked, spent: eventId })
      return pending.questionId ? runs.askAgain(run.runId, sequence, pending.invocationId, question) : undefined
    }
  }
  return runs.apply({ ...stepFor(pending), usedAnswer }, sequence)
}

/**
 * Die Frist ist um: Was der Lauf genutzt hat, bleibt gültig (E332), auch für seine weiteren Schritte zur selben Frage.
 * Ebenso eine Freigabe, auf die der Schritt schon wartete, als sie kam (E357), wenn kein anderer Lauf sie nutzte (`release`).
 * Jeder andere Schritt ist abgelehnt, auch wenn eine Freigabe von vor der Frist da ist (E334).
 */
function overdue(run: WorkflowRun, pending: Pending, gate: Gate, verdict: DecisionVerdict, runs: Runs) {
  if (verdict.kind === 'released' && (usedBefore(run, pending, gate, verdict) || awaitedBefore(gate, verdict)))
    return release(run, pending, gate, verdict, runs)
  const step = gate.used ? { ...stepFor(pending), usedAnswer: gate.used } : stepFor(pending, 'expired')
  return runs.apply(step, run.checkpoints.length)
}

/**
 * Nutzte der ungeklärte Schritt diese Freigabe schon, ohne sie zu nennen? So steht es in Journalen von vor
 * workflow-board/94. Kam sie erst nach seinem Prüfpunkt, kann er sie nicht genutzt haben.
 */
function usedUnnamed(run: WorkflowRun, { questionId, invocationId }: Pending, { used }: Gate, { at }: Released) {
  const issuing = questionId ? undefined : issuingOf(run, invocationId)
  return !used && !!issuing && (at === undefined || at <= issuing.at)
}

/**
 * Nutzte der Lauf diese Freigabe schon vor der Frist, an diesem Schritt oder an einem anderen (zwei Schritte
 * hintereinander, parallele Zweige, eine Schleife)? Nennt die Frage des Schritts sie als verbraucht, zählt sie für ihn nicht.
 */
function usedBefore(run: WorkflowRun, pending: Pending, gate: Gate, verdict: Released) {
  if (usedUnnamed(run, pending, gate, verdict)) return true
  const { interactionId, spent } = gate.asked
  const { eventId, at } = verdict
  return spent !== eventId && usedHere(run, { interactionId, eventId }, at)
}

/** Kam die Freigabe, als der Schritt schon auf sie wartete? */
const awaitedBefore = ({ asks, asked }: Gate, verdict: Released) =>
  cameWhileWaiting(verdict, asks, asked.spent ? [asked.spent] : [])

function decide(run: WorkflowRun, pending: Pending, gate: Gate, verdict: DecisionVerdict, runs: Runs) {
  if (verdict.kind === 'open') return undefined
  if (isLapsed(verdict)) return overdue(run, pending, gate, verdict, runs)
  if (verdict.kind === 'refused') return runs.apply(stepFor(pending, verdict.cause), run.checkpoints.length)
  return verdict.eventId === gate.asked.spent ? undefined : release(run, pending, gate, verdict, runs)
}

/** Antwortet einem wartenden Entscheidungsschritt, sobald die Entscheidung freigibt oder ablehnt; einer je Takt. */
export async function resumeDecisions(
  decisions: DecisionSource,
  environment: AbsolutePath,
  run: WorkflowRun,
  runs: Runs,
  accept: ReturnType<typeof createDispatch>['accept'],
  owns: () => boolean
) {
  const last = openPoint(run)
  const refused = last?.state.pending.find((pending) => refusedBefore(run, pending))
  // Die Ablehnung steht fest, auch wenn die Frage gerade nicht zu lesen ist.
  if (refused) return void accept(runs.apply(rejection(refused), run.checkpoints.length))
  const port = decisions()
  if (!port || !last) return
  for (const pending of last.state.pending) {
    const gate = gateOf(run, pending)
    if (!gate) continue
    const verdict = await port.verdict(environment, gate.asked.interactionId, releaseOf(gate.wait))
    if (!owns()) return
    const change = decide(run, pending, gate, verdict, runs)
    if (!change) continue
    accept(change)
    // Der nächste Takt liest den neuen Prüfpunkt, bevor ein weiterer Zweig antwortet.
    return
  }
}
