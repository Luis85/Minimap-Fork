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

/** Ob diese Zeile entstand, als der Nutzer die Session von Hand in genau dieses Ticket schrieb. */
const writtenByHand = ({ linked, file, id, title }: BoardSession, ticket: Ticket): boolean =>
  linked === true && file === ticket.path && id === ticketId(ticket) && title === ticket.title

/**
 * Beim Ticket dazu, welche bloß verknüpft sind (remote-control/536). Wer in der Datei steht, arbeitet daran, außer eine
 * Zeile belegt das Verknüpfen von Hand (`writtenByHand`): Sonst gäbe eine, die nur ähnlich heißt oder zu einer anderen
 * Fassung gehört, das Ticket für einen zweiten Schreiber frei.
 */
function joinedTicket(ticket: Ticket, rows: readonly BoardSession[] = []): Ticket {
  const says = rows.filter((row) => !ticket.sessions.includes(row.session) || writtenByHand(row, ticket))
  const working = new Set(rows.flatMap(({ linked, session }) => (linked ? [] : [session])))
  const onlyLinked = [...new Set(says.map(({ session }) => session))].filter((id) => !working.has(id))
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

/**
 * Was sich der Rechner merkt, wenn eine Session in die Datei kommt. Verknüpft der Nutzer sie bloß (`linked`), eine Zeile,
 * die das für diese Datei sagt; stand sie schon darin oder arbeitet sie daran (`known`), bleibt es, wie es war. Sonst
 * arbeitet sie daran, und eine Zeile braucht es nur, wenn eine andere noch das Gegenteil sagt.
 */
export function rowForLink(
  ticket: Ticket,
  { sessionId: session, linked, known }: { sessionId: SessionId; linked?: true | undefined; known: boolean },
  rows: readonly BoardSession[]
): BoardSession | undefined {
  const row = { kind: 'ticket' as const, id: ticketId(ticket), title: ticket.title, session }
  if (linked) return known ? undefined : { ...row, linked, file: ticket.path }
  const denied = (one: BoardSession) =>
    one.linked && one.kind === 'ticket' && one.session === session && (one.id === row.id || one.title === row.title)
  return rows.some(denied) ? row : undefined
}

/** Ein einzelnes Ticket nach dem Schreiben, wie das Board es zeigt. */
export function withTicketSessions(ticket: Ticket, rows: readonly BoardSession[]): Ticket {
  return joinedTicket(
    ticket,
    rows.filter((row) => row.kind === 'ticket' && row.id === ticketId(ticket))
  )
}
