import type { AbsolutePath } from '../../shared/brands'
import type { Disposable } from './disposable'

/** Ein anderer Weg hält das Ticket schon: ein laufender Start oder ein Workflow-Lauf, der noch nicht zu Ende ist. */
export type TicketHeld = { reason: 'held' }

/**
 * Höchstens ein automatischer Weg je Ticket und Umgebung (workflows/28): Autopilot und Workflow-Auslöser fragen
 * vor jedem Start dieselbe Instanz. `claim` antwortet ohne zu warten, damit zwischen Prüfen und Reservieren niemand
 * dazwischenkommt.
 */
export interface TicketClaims {
  /** Hält das Ticket (`ticket` relativ zur Umgebung), bis der Aufrufer es freigibt. */
  claim(environment: AbsolutePath, ticket: string): Disposable | TicketHeld
}
