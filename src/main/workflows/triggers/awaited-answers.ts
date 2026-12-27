/**
 * Meldet den Interaktionsseiten, auf welche neuen Antworten die Läufe einer Umgebung warten (workflow-board/94, E322): Nur
 * dann bietet das Fenster „Noch einmal freigeben“ an. Maßgeblich ist das Laufjournal; ist es nicht zu lesen, wartet keiner.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { readDecisionQuestion } from '../../../shared/workflows/decision-question'
import type { UsedAnswer, WorkflowRun } from '../../../shared/workflows/journal'
import type { createWorkflowRuns } from '../runs'
import type { DecisionSource } from './decision-wait'
import { openPoint } from './open-point'

/** Die Antworten, die für einen wartenden Schritt dieses Laufs nicht zählen. */
function awaitedOf(run: WorkflowRun): UsedAnswer[] {
  return (openPoint(run)?.state.pending ?? []).flatMap(({ status, questionId }) => {
    const asked = status === 'waiting' ? readDecisionQuestion(questionId) : undefined
    return asked?.spent ? [{ interactionId: asked.interactionId, eventId: asked.spent }] : []
  })
}

/**
 * Umgebungen, für die zuletzt wartende Läufe gemeldet sind. Die Interaktionsseiten behalten den Stand länger, als ein
 * Laufmonitor lebt: Endet der letzte wartende Lauf in einer geschlossenen Umgebung, nimmt ihn erst der nächste zurück.
 */
export type AwaitingEnvironments = Set<AbsolutePath>

export function createAwaitedReport(
  decisions: DecisionSource,
  environment: AbsolutePath,
  runs: Pick<ReturnType<typeof createWorkflowRuns>, 'list'>,
  awaiting: AwaitingEnvironments
) {
  return () => {
    const all = runs.list()
    const answers = 'reason' in all ? [] : all.runs.flatMap(awaitedOf)
    // Wartet und wartete keiner, bleibt die Erweiterung ungestört: Schon die Frage nach dem Port startet sie.
    if (answers.length === 0 && !awaiting.has(environment)) return
    const port = decisions()
    // Abgeschaltet nimmt niemand die Meldung an; der bisherige Stand gilt dann weiter als gemeldet.
    if (!port) return
    if (answers.length > 0) awaiting.add(environment)
    else awaiting.delete(environment)
    port.awaited(environment, answers)
  }
}
