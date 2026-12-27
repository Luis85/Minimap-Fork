/**
 * Meldet den Interaktionsseiten, auf welche neuen Antworten Läufe warten (workflow-board/94 und 96): dieselben Regeln für
 * Workflow-Läufe und für Ticketläufe des Autopiloten.
 */
import type { AwaitedAnswer, AwaitingRuns } from './release-again'

/** Der Teil des Ports `WorkflowDecisions`, der die Meldung annimmt. */
interface AwaitedPort<Environment> {
  awaited(environment: Environment, answers: readonly AwaitedAnswer[], by: AwaitingRuns): void
}

/** `awaiting`: Umgebungen, für die zuletzt wartende Läufe gemeldet sind; sie überlebt den, der meldet. */
export function awaitedReporter<Environment>(
  port: () => AwaitedPort<Environment> | undefined,
  by: AwaitingRuns,
  awaiting: Set<Environment>
) {
  return (environment: Environment, answers: readonly AwaitedAnswer[]): void => {
    // Wartet und wartete keiner, bleibt die Erweiterung ungestört: Schon die Frage nach dem Port startet sie.
    if (answers.length === 0 && !awaiting.has(environment)) return
    const extension = port()
    // Abgeschaltet nimmt niemand die Meldung an; der bisherige Stand gilt dann weiter als gemeldet.
    if (!extension) return
    if (answers.length > 0) awaiting.add(environment)
    else awaiting.delete(environment)
    extension.awaited(environment, answers, by)
  }
}
