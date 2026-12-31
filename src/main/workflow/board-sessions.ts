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

const joined = <T extends { sessions: SessionId[] }>(one: T, rows: readonly BoardSession[] | undefined): T =>
  rows?.length ? { ...one, sessions: [...new Set([...one.sessions, ...rows.map(({ session }) => session)])] } : one

/** Beim Ticket dazu, welche bloß verknüpft sind; wer in der Datei steht, arbeitet an ihm (remote-control/536). */
function joinedTicket(ticket: Ticket, rows: readonly BoardSession[] = []): Ticket {
  const working = new Set([...ticket.sessions, ...rows.flatMap(({ linked, session }) => (linked ? [] : [session]))])
  const onlyLinked = [...new Set(rows.map(({ session }) => session))].filter((id) => !working.has(id))
  return { ...joined(ticket, rows), ...(onlyLinked.length > 0 && { onlyLinked }) }
}

/** Je Kennung die Verknüpfungen dieser Art. */
function sessionsBy(kind: BoardSession['kind'], rows: readonly BoardSession[], targets: readonly Named[]) {
  const found = new Map<string, BoardSession[]>()
  const titles = new Map(targets.map(({ id, title }) => [id, title]))
  for (const row of rows) {
    if (row.kind !== kind) continue
    // Fast immer stimmt beides; nur sonst sieht es alle Ziele durch.
    const id = titles.get(row.id) === row.title ? row.id : holderOf(row, targets)
    if (id !== undefined) found.set(id, [...(found.get(id) ?? []), row])
  }
  return found
}

/** Der Stand des Boards mit diesen Verknüpfungen; ohne welche derselbe. */
export function withBoardSessions(snapshot: WorkflowSnapshot, rows: readonly BoardSession[]): WorkflowSnapshot {
  if (!rows.length) return snapshot
  const tickets = sessionsBy('ticket', rows, namedTickets(snapshot.tickets))
  const features = sessionsBy('feature', rows, snapshot.features)
  return {
    ...snapshot,
    tickets: snapshot.tickets.map((one) => joinedTicket(one, tickets.get(ticketId(one)))),
    features: snapshot.features.map((one) => joined(one, features.get(one.id)))
  }
}

/**
 * Welche Verknüpfungen gehen, wenn sich diese Sessions vom Ziel lösen: die, die das Board an ihm zeigt, auch unter seiner
 * früheren Kennung. Was einem anderen der `targets` gehört, bleibt, auch bei gleichem Titel (remote-control/536).
 */
export const looseFrom =
  (kind: BoardSession['kind'], target: Named, sessions: readonly SessionId[], targets: readonly Named[]) =>
  (row: BoardSession): boolean =>
    row.kind === kind &&
    sessions.includes(row.session) &&
    (row.id === target.id || row.title === target.title) &&
    holderOf(row, targets) === target.id

/** Ob erst das ganze Board sagt, wem eine dieser Verknüpfungen gehört: Kennung und Titel nennen nicht dasselbe Ziel. */
export const needsBoard = (kind: BoardSession['kind'], { id, title }: Named, rows: readonly BoardSession[]): boolean =>
  rows.some((row) => row.kind === kind && (row.id === id) !== (row.title === title))

/** Die Tickets, wie `looseFrom` sie braucht. */
export const namedTickets = (tickets: readonly Ticket[]): Named[] =>
  tickets.map((ticket) => ({ id: ticketId(ticket), title: ticket.title }))

/** Ein einzelnes Ticket nach dem Schreiben, wie das Board es zeigt. */
export function withTicketSessions(ticket: Ticket, rows: readonly BoardSession[]): Ticket {
  return joinedTicket(
    ticket,
    rows.filter((row) => row.kind === 'ticket' && row.id === ticketId(ticket))
  )
}
