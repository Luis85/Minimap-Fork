/**
 * Welche Antwort einer benannten Entscheidung schon ein Lauf genutzt hat (workflow-board/94, E322): Eine Freigabe gilt nur
 * für einen Lauf. Belegt ist es allein im Laufjournal, am Prüfpunkt, der den Schritt freigibt (`usedAnswer`). Ein
 * aufgerufener Lauf und sein Aufrufer sind zwei Läufe. Rein.
 */
import { readDecisionQuestion } from '../../../shared/workflows/decision-question'
import type { UsedAnswer, WorkflowCheckpoint, WorkflowRun } from '../../../shared/workflows/journal'

/** Lief der Schritt nach diesem Prüfpunkt belegt nicht weiter? `blocked`: Die Fortsetzung begann nie. */
const stopped = ({ kind, outcome }: WorkflowCheckpoint) =>
  kind === 'reject' || kind === 'blocked' || outcome === 'failed'

/**
 * Gab dieser Prüfpunkt eine Entscheidung frei, ohne die Antwort zu nennen? So stehen sie in Journalen von vor
 * workflow-board/94; dort ist auch eine Ablehnung nicht vermerkt (`refused`). Ging der Schritt danach belegt nicht weiter,
 * blieb die Antwort ungenutzt; sonst gilt sie als genutzt.
 */
function unnamed({ checkpoints }: WorkflowRun, point: WorkflowCheckpoint, interactionId: string): boolean {
  if (point.kind !== 'answer' || point.refused) return false
  if (readDecisionQuestion(point.questionId)?.interactionId !== interactionId) return false
  const after = checkpoints.slice(point.sequence).filter(({ invocationId }) => invocationId === point.issued[0])
  return !after.some(stopped)
}

const names = (used: UsedAnswer, { interactionId, eventId }: UsedAnswer) =>
  used.interactionId === interactionId && used.eventId === eventId

function uses(run: WorkflowRun, answer: UsedAnswer, since: number): boolean {
  return run.checkpoints.some((point) => {
    const { usedAnswer } = point
    if (usedAnswer) return names(usedAnswer, answer)
    return point.at >= since && unnamed(run, point, answer.interactionId)
  })
}

/**
 * Hat ein anderer Lauf als `runId` diese Antwort genutzt? Eine ungenannte zählt für jede Antwort, außer ihr Lauf nutzte sie
 * vor `since`: Dann ist die Antwort, um die es geht, sicher neuer. `since` ist, wann sie gespeichert wurde, soweit bekannt.
 */
export function usedElsewhere(runId: string, answer: UsedAnswer, all: readonly WorkflowRun[], since = 0): boolean {
  return all.some((run) => run.runId !== runId && uses(run, answer, since))
}

/** Ging der Lauf nach diesem Prüfpunkt belegt weiter? */
const wentOn = ({ checkpoints }: WorkflowRun, point: WorkflowCheckpoint) =>
  checkpoints
    .slice(point.sequence)
    .some(
      (after) => after.invocationId === point.issued[0] && (after.kind === 'complete' || after.outcome === 'completed')
    )

/**
 * Hat dieser Lauf die jüngste Antwort der Frage schon genutzt, gleich an welchem Schritt? Im Zweifel nein: Eine ungenannte
 * zählt nur, wenn der Schritt belegt weiterlief, nachdem die Antwort gespeichert war (`at`); ohne diese Zeit zählt sie nicht.
 */
export function usedHere(run: WorkflowRun, answer: UsedAnswer, at = Infinity): boolean {
  return run.checkpoints.some((point) => {
    if (point.usedAnswer) return names(point.usedAnswer, answer)
    return point.at > at && unnamed(run, point, answer.interactionId) && wentOn(run, point)
  })
}

/** Beansprucht der neue Prüfpunkt von `run` eine Antwort, die ein anderer Lauf schon nennt? Fragt die Ablage beim Schreiben. */
export function claimsUsed(run: WorkflowRun, all: readonly WorkflowRun[]): boolean {
  const answer = run.checkpoints.at(-1)?.usedAnswer
  return !!answer && usedElsewhere(run.runId, answer, all, Infinity)
}
