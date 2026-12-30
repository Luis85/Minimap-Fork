/** Legt die Verknüpfungen, die der Rechner sich merkt (remote-control/265), über die `sessions:` der Dateien. */
import type { SessionId } from '../../shared/brands'
import type { Ticket, WorkflowSnapshot } from '../../shared/workflow/model'
import type { BoardSession } from '../ports/board-sessions'

type Named = Pick<BoardSession, 'id' | 'title'>
export const ticketId = ({ feature, number }: Pick<Ticket, 'feature' | 'number'>): string => `${feature}/${number}`

/**
 * Wozu eine Verknüpfung heute gehört. Zieht ein Ticket um, nimmt womöglich ein anderes seine Nummer: Erst zählt beides
 * zusammen, dann der Titel, wenn ihn nur eines trägt, zuletzt die Kennung.
 */
function holderOf(row: Named, targets: readonly Named[]): string | undefined {
  const titled = targets.filter(({ title }) => title === row.title)
  if (titled.some(({ id }) => id === row.id)) return row.id
  if (titled.length === 1) return titled[0]!.id
  return targets.some(({ id }) => id === row.id) ? row.id : undefined
}

const joined = <T extends { sessions: SessionId[] }>(one: T, more: readonly SessionId[] | undefined): T =>
  more ? { ...one, sessions: [...new Set([...one.sessions, ...more])] } : one

/** Je Kennung die Sessions dieser Art. */
function sessionsBy(kind: BoardSession['kind'], rows: readonly BoardSession[], targets: readonly Named[]) {
  const found = new Map<string, SessionId[]>()
  for (const row of rows) {
    const id = row.kind === kind ? holderOf(row, targets) : undefined
    if (id !== undefined) found.set(id, [...(found.get(id) ?? []), row.session])
  }
  return found
}

/** Der Stand des Boards mit diesen Verknüpfungen; ohne welche derselbe. */
export function withBoardSessions(snapshot: WorkflowSnapshot, rows: readonly BoardSession[]): WorkflowSnapshot {
  if (!rows.length) return snapshot
  const named = snapshot.tickets.map((ticket) => ({ id: ticketId(ticket), title: ticket.title }))
  const tickets = sessionsBy('ticket', rows, named)
  const features = sessionsBy('feature', rows, snapshot.features)
  return {
    ...snapshot,
    tickets: snapshot.tickets.map((one) => joined(one, tickets.get(ticketId(one)))),
    features: snapshot.features.map((one) => joined(one, features.get(one.id)))
  }
}

/** Welche Verknüpfungen gehen, wenn sich diese Sessions vom Ziel lösen, auch unter seinem früheren Namen. */
export const looseFrom =
  (kind: BoardSession['kind'], target: Named, sessions: readonly SessionId[]) =>
  (row: BoardSession): boolean =>
    row.kind === kind && sessions.includes(row.session) && (row.id === target.id || row.title === target.title)

/** Ein einzelnes Ticket nach dem Schreiben, wie das Board es zeigt. */
export function withTicketSessions(ticket: Ticket, rows: readonly BoardSession[]): Ticket {
  const own = rows.filter((row) => row.kind === 'ticket' && row.id === ticketId(ticket)).map(({ session }) => session)
  return joined(ticket, own.length ? own : undefined)
}
