/**
 * Die Folge einzelner Tickets (workflow-board/101, ADR 0074): `.minimap/ticket-order.json` nennt nur, was jemand
 * ausdrücklich geordnet hat, je Zeile `<bereich>/<nn>`. Sie geht der Ordnung nach Epic, Feature und Nummer vor
 * (`src/shared/autopilot/queue.ts`) und sagt nie, wer an einem Ticket arbeitet. Rein: aus dem Text die Folge oder das
 * Problem, aus der Folge der Text, und was beim nächsten Ordnen herausfällt. Lesen und Schreiben der Datei liegen in
 * `src/main/workflow/ticket-order.ts`.
 */
import { childEntry, ROOT_ENTRY } from '../brands'
import { markdownShape } from '../text-shape'
import { isRecord } from '../util/as-object'
import { isArchived, isClosed } from './board'
import { ticketLocation } from './markdown'
import type { Ticket, TicketOrder, WorkflowSnapshot } from './model'
import { parsedJson } from './repo-config'

/** Immer dieser Pfad im Hauptordner der Umgebung, auch wenn die Tickets woanders liegen. */
export const TICKET_ORDER_PATH = childEntry(ROOT_ENTRY, '.minimap', 'ticket-order.json')
const TICKET_ORDER_VERSION = 1
/** So viele Tickets nimmt ein Aufruf höchstens. Eine längere Datei gilt ganz und wird nie gekürzt. */
export const MAX_ORDERED_TICKETS = 5_000
/** Ein Eintrag: Ordner des Bereichs und Nummer des Tickets. */
export const TICKET_ENTRY = /^[^/\\\p{Cc}]{1,200}\/\d{1,9}$/u

/** Ohne Datei hat noch niemand geordnet; auch darauf bezieht sich, wer als Erster ordnet. */
export const NO_TICKET_ORDER: TicketOrder = { tickets: [], revision: 'none' }

type TicketId = Pick<Ticket, 'feature' | 'number'>

/** `07` und `7` sind dasselbe Ticket; ein Ordnername zählt in jeder Unicode-Form. */
const keyOf = ({ feature, number }: TicketId): string => `${feature.normalize('NFC')}/${Number(number)}`

function entryKey(entry: string): string {
  const at = entry.lastIndexOf('/')
  return keyOf({ feature: entry.slice(0, at), number: entry.slice(at + 1) })
}

/** Jedes Ticket nur einmal, an seiner ersten Stelle. */
function unique(entries: readonly string[]): string[] {
  const seen = new Set<string>()
  return entries.filter((entry) => {
    const key = entryKey(entry)
    return !seen.has(key) && !!seen.add(key)
  })
}

/** Der Platz eines Tickets in der Folge, vorn zuerst; alle nicht geordneten stehen gleichauf dahinter. */
export function orderRank(order: readonly string[]): (ticket: TicketId) => number {
  const ranks = new Map(unique(order).map((entry, index) => [entryKey(entry), index]))
  return (ticket) => ranks.get(keyOf(ticket)) ?? ranks.size
}

/**
 * Die Folge aus dem Text der Datei oder warum sie nicht gilt. Eine einzelne Zeile, die kein Ticket nennt, zählt wie ein
 * fehlendes Ticket und hält die übrigen nicht auf; ohne Liste `tickets` ist die ganze Datei ungültig.
 */
export function parseTicketOrder(
  text: string
): { tickets: string[] } | { problem: NonNullable<TicketOrder['problem']> } {
  const value = parsedJson(text)
  if (!isRecord(value)) return { problem: 'invalid' }
  const { version = TICKET_ORDER_VERSION, tickets } = value
  if (typeof version === 'number' && version > TICKET_ORDER_VERSION) return { problem: 'version' }
  if (version !== TICKET_ORDER_VERSION || !Array.isArray(tickets)) return { problem: 'invalid' }
  return { tickets: unique(tickets.filter((one) => typeof one === 'string' && TICKET_ENTRY.test(one))) }
}

/**
 * Der Text der Datei: ein Ticket je Zeile, damit Änderungen im Diff klein bleiben. Schlüssel, die Minimap nicht kennt,
 * Zeilenenden und BOM kommen aus `previous`.
 */
export function ticketOrderText(tickets: readonly string[], previous?: string): string {
  const before = parsedJson(previous)
  const unknown = isRecord(before)
    ? Object.entries(before).filter(([key]) => key !== 'version' && key !== 'tickets')
    : []
  const value = Object.fromEntries([['version', TICKET_ORDER_VERSION], ['tickets', tickets], ...unknown])
  const text = `${JSON.stringify(value, null, 2)}\n`
  return previous === undefined ? text : markdownShape.reshape(text, markdownShape.shapeOf(previous))
}

/**
 * Was vom Gewünschten in die Datei kommt (`kept`) und was nicht (`dropped`): erledigte, archivierte und fehlende Tickets.
 * Erledigt ist eines mit einer Fassung in einem Worktree erst, wenn es der Hauptordner sagt (`doneInMain`). Was sich nur
 * gerade nicht lesen ließ oder das Board wegen seiner Grenzen weglässt, bleibt; `complete: false`: Fehlt es, weiß das
 * hier niemand sicher, etwa ohne die Worktrees.
 */
export function orderedForBoard(
  wanted: readonly string[],
  { tickets, unreadable, truncated, doneInMain = [], problem, worktreesUnread }: WorkflowSnapshot,
  complete = true
): { kept: string[]; dropped: string[] } {
  const done = new Set(doneInMain)
  const finished = (ticket: Ticket) =>
    ticket.worktree === undefined ? isClosed(ticket) || isArchived(ticket) : done.has(ticket.path)
  const open = new Set(tickets.filter((ticket) => !finished(ticket)).map(keyOf))
  const over = new Set(tickets.map(keyOf))
  const unread = new Set(unreadable.flatMap((path) => ticketLocation(path) ?? []).map(keyOf))
  const cut = new Set(truncated?.ticketsOf.map((feature) => feature.normalize('NFC')))
  const unsure = !complete || !!worktreesUnread || !!problem || !!truncated?.features
  const stays = (entry: string): boolean => {
    const key = entryKey(entry)
    if (open.has(key) || unread.has(key)) return true
    if (over.has(key)) return false
    return unsure || cut.has(entry.slice(0, entry.lastIndexOf('/')).normalize('NFC'))
  }
  return parted(unique(wanted), stays)
}

function parted(entries: readonly string[], stays: (entry: string) => boolean) {
  return { kept: entries.filter(stays), dropped: entries.filter((entry) => !stays(entry)) }
}

/**
 * Ordnet jemand, der nicht alle Tickets sieht, entscheidet über das, was schon in der Folge stand (`before`), das ganze
 * Board: Ein Eintrag, dessen Ticket nur ihm verborgen ist, gehört einem anderen und bleibt. Was er neu hineinstellt,
 * zählt nur, wenn er es selbst sieht; so erfährt er nicht, was es sonst noch gibt.
 */
export function withOthersKept(
  wanted: readonly string[],
  before: readonly string[],
  own: { kept: readonly string[] },
  whole: { kept: readonly string[] }
): { kept: string[]; dropped: string[] } {
  const keys = (entries: readonly string[]) => new Set(entries.map(entryKey))
  const [had, seen, there] = [keys(before), keys(own.kept), keys(whole.kept)]
  return parted(unique(wanted), (entry) => {
    const key = entryKey(entry)
    return seen.has(key) || (had.has(key) && there.has(key))
  })
}
