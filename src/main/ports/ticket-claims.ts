import type { AbsolutePath } from '../../shared/brands'
import type { Disposable } from './disposable'

/** Ein anderer Weg hält das Ticket schon: ein laufender Start oder ein Workflow-Lauf, der noch nicht zu Ende ist. */
type TicketHeld = { reason: 'held' }

/** Das Laufjournal ist nicht lesbar, und in dieser Umgebung könnte ein Workflow das Ticket halten. */
type JournalUnreadable = { reason: 'journal' }

/** Ob jemand das Ticket hält, ist noch nicht bekannt (Status der Sessions); wer fragt, versucht es später noch einmal. */
type TicketUnknown = { reason: 'unknown' }

/** Ein anderer Rechner hat das Ticket beansprucht: Sein Branch liegt auf dem Remote (ADR 0029). */
type TicketRemote = { reason: 'remote' }

/** Der Autopilot eines anderen Prozesses (ADR 0030) könnte das Ticket gerade starten; das klärt sich nach kurzer Zeit. */
type TicketHeadless = { reason: 'headless' }

/** Der Anspruch eines Workflows auf ein Ticket seiner Umgebung (`workflowTicketClaim`). */
export type ClaimTicket = (
  ticket: string
) => Promise<Disposable | TicketHeld | TicketRemote | TicketUnknown | TicketHeadless>

/**
 * Höchstens ein automatischer Weg je Ticket und Umgebung (workflows/28): Autopilot und Workflow-Auslöser fragen
 * vor jedem Start dieselbe Instanz. `claim` antwortet ohne zu warten, damit zwischen Prüfen und Reservieren niemand
 * dazwischenkommt.
 */
export interface TicketClaims {
  /** Hält das Ticket (`ticket` relativ zur Umgebung), bis der Aufrufer es freigibt. */
  claim(environment: AbsolutePath, ticket: string): Disposable | TicketHeld | JournalUnreadable
}
