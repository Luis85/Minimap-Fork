/**
 * Wer hält das Ticket (always-on-agents Q2, workflows/28): die eine Regel für Autopilot, Workflow-Auslöser und
 * Oberfläche, aus den verknüpften Sessions. Reine Funktion. Was gerade erst startet, sieht sie nicht; dafür
 * reserviert der Hauptprozess das Ticket (`TicketClaims` in `src/main/ports/ticket-claims.ts`).
 */
import type { Session } from '../session'
import { isLiveSession, linkedSessions } from './board'
import type { Ticket } from './model'

type ClaimSession = Pick<Session, 'id' | 'status'> & Partial<Pick<Session, 'replaces' | 'archived' | 'location'>>

/** Ein abgerissener Chat hat weder Ort noch Status. Nur ein bestätigtes Ende gibt sein Ticket frei. */
function holdsTicket(session: ClaimSession) {
  if (session.archived) return false
  return session.status !== 'ended' || session.location !== 'nowhere'
}

/** Dieselbe Zuordnung für Auswahl, letzte Startprüfung, erneuten Versuch und Einstieg im Dialog. */
export function ticketClaim<T extends ClaimSession>(
  ticket: Pick<Ticket, 'sessions'>,
  find: (id: string) => T | undefined
): { reason: 'live' | 'unknown'; session?: T } | undefined {
  const session = linkedSessions(ticket, find).find(holdsTicket)
  if (session) return { reason: isLiveSession(session) && session.status ? 'live' : 'unknown', session }
  if (ticket.sessions.some((id) => !find(id))) return { reason: 'unknown' }
  return undefined
}
