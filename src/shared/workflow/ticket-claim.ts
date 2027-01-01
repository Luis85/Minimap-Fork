/**
 * Wer hält das Ticket (always-on-agents Q2, workflows/28): die eine Regel für Autopilot, Workflow-Auslöser und
 * Oberfläche, aus den verknüpften Sessions. Reine Funktion. Was gerade erst startet, sieht sie nicht; dafür
 * reserviert der Hauptprozess das Ticket (`TicketClaims` in `src/main/ports/ticket-claims.ts`).
 */
import { folderKey, type PathPlatform } from '../path-containment'
import type { Session } from '../session'
import { isLiveSession, linkedSessions } from './board'
import type { Ticket } from './model'
import { relativePath } from './paths'

/**
 * Warum der Autopilot ein Ticket nicht reservieren konnte (`TicketClaims`): Ein Workflow hält es, oder das Laufjournal
 * der Workflows ist nicht lesbar.
 */
export const CLAIM_REASONS = ['workflow', 'journal'] as const

type ClaimSession = Pick<Session, 'id' | 'status'> & Partial<Pick<Session, 'replaces' | 'archived' | 'location'>>

/**
 * Ein Ticket seiner Umgebung als Schlüssel, für jeden Vergleich beim Anspruch derselbe: Auslöser, Board, Verlauf und
 * Reservierung schreiben Pfad und Ordner verschieden. Nachsichtig wie `sameFolder`: Zwei Schreibungen, die
 * auf dem System dieselbe Datei meinen, dürfen nie zwei Wege freigeben.
 */
export function ticketKey(environment: string, ticket: string, platform: PathPlatform): string {
  const key = folderKey(`${environment}/${relativePath(ticket) ?? ticket}`.normalize('NFC'), platform)
  return platform === 'darwin' ? key.toLowerCase() : key
}

/** Ein abgerissener Chat hat weder Ort noch Status. Nur ein bestätigtes Ende gibt sein Ticket frei. */
function holdsTicket(session: ClaimSession) {
  if (session.archived) return false
  return session.status !== 'ended' || session.location !== 'nowhere'
}

/** Ob diese Session zu denen gehört, die noch weitermachen, auch unter einer früheren Kennung. */
export const goesOnIn = ({ id, replaces = [] }: Pick<ClaimSession, 'id' | 'replaces'>, awaited: readonly string[]) =>
  [id, ...replaces].some((one) => awaited.includes(one))

/**
 * Dieselbe Zuordnung für Auswahl, letzte Startprüfung, erneuten Versuch und Einstieg im Dialog. `awaited`: Sessions, die
 * noch weitermachen, weil ihr Lauf auf den Nutzer wartet oder Minimap sie weckt. Sie halten das Ticket auch beendet
 * (remote-control/543).
 */
export function ticketClaim<T extends ClaimSession>(
  ticket: Pick<Ticket, 'sessions'>,
  find: (id: string) => T | undefined,
  awaited: readonly string[] = []
): { reason: 'live' | 'unknown'; session?: T } | undefined {
  const sessions = linkedSessions(ticket, find)
  const session = sessions.find(holdsTicket)
  if (!session && sessions.some((one) => goesOnIn(one, awaited))) return { reason: 'live' }
  if (session) return { reason: isLiveSession(session) && session.status ? 'live' : 'unknown', session }
  if (ticket.sessions.some((id) => !find(id))) return { reason: 'unknown' }
  return undefined
}
