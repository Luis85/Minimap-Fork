/**
 * Port „Entscheidungen für Workflows“ (agent-driven-interactions/22, Q47, architektur.md „Wiederverwendung“): Ein
 * wartender Workflow-Zweig oder Ticketlauf des Autopiloten fragt nach dem Stand einer benannten Entscheidung, ohne den Speicher der
 * Interaktionsseiten zu kennen oder zu beschreiben, und sagt, auf welche neue Antwort er wartet. Die Interaktionsseiten bieten ihn über den Behälter der Beiträge;
 * abgeschaltet fehlt er, und kein Zweig rückt vor.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AwaitedAnswer, AwaitingRuns } from '../../shared/interactions/release-again'
import type { DecisionRelease, DecisionVerdict } from '../../shared/interactions/decision-release'

export interface WorkflowDecisions {
  /** Der Stand der Entscheidung `interactionId` dieser Umgebung; eine fremde oder unbekannte ist `open`/`missing`. */
  verdict(environment: AbsolutePath, interactionId: string, release: DecisionRelease): Promise<DecisionVerdict>
  /**
   * Auf welche neuen Antworten Läufe dieser Umgebung gerade warten (workflow-board/94, E322): je wartendem Schritt die
   * bisherige, die für ihn nicht zählt. Jede Meldung ist der ganze Stand der Läufe von `by`; sie beantwortet nichts.
   */
  awaited(environment: AbsolutePath, answers: readonly AwaitedAnswer[], by: AwaitingRuns): void
}
