/**
 * Port „Entscheidungsläufe des Autopiloten“ (agent-driven-interactions/22, Q47): Gegenstück zu
 * `AutopilotQuestionRuns` für eine benannte Entscheidung der Interaktionsseiten. Ein Ticketlauf des Autopiloten in
 * einer Hintergrund-Session wartet auf die Entscheidung `interactionId`; der Koordinator hält die Session an, sobald
 * ihr Zug endet, und setzt sie erst nach einer Freigabe fort. Die Zuordnung kommt aus einem bekannten Lauf des
 * Autopiloten, nie aus der Seite oder dem Agenten.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AttachId } from '../../shared/claude/claude-cli'
import type { DecisionRelease } from '../../shared/interactions/decision-release'

type AutopilotDecisionPhase = 'active' | 'holding' | 'waiting' | 'resuming' | 'resumed' | 'refused' | 'uncertain'

export interface AutopilotDecisionRun {
  ticket: string
  startedAt: number
  checkout: string | null
  cwd: AbsolutePath
  sessionId: SessionId
  actor: string
  interactionId: string
  release: DecisionRelease
  phase: AutopilotDecisionPhase
  stoppedId?: AttachId | undefined
  /** Ergebnisse, die nicht (mehr) freigeben: die beim Beginn des Wartens schon geltende Freigabe, frühere Runden. */
  spent?: readonly string[] | undefined
  /** Die Freigabe, mit der der Lauf fortgesetzt wird; vor dem Prozessstart gespeichert. */
  released?: { eventId: string; version: number } | undefined
  /** Warum die Entscheidung den Lauf nicht freigibt; die Session bleibt angehalten. */
  refused?: string | undefined
}

type Change = Pick<Partial<AutopilotDecisionRun>, 'phase' | 'stoppedId' | 'released' | 'refused'>

export interface AutopilotDecisionRuns {
  /** Die bekannten Entscheidungsläufe der Umgebung. */
  list(root: AbsolutePath): Promise<readonly AutopilotDecisionRun[]>
  /** Atomar nur, wenn der gespeicherte Lauf noch genau `expected` ist. */
  update(root: AbsolutePath, expected: AutopilotDecisionRun, change: Change): Promise<boolean>
}
