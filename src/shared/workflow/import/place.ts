/**
 * Verteilt die Tickets eines Imports auf ihre Features und nummeriert sie je
 * Feature (Spec anforderungen-importieren, Entscheidungen 5 und 7): nach `order`
 * als Zahl, sonst nach Titel. In einem vorhandenen Ordner eines früheren
 * Imports zählen die Nummern nach den dort vergebenen weiter.
 */
import { compareText } from '../../util/compare'
import { ticketPlace } from './hierarchy'
import { statusTarget, typeTarget } from './mapping'
import type { ImportExisting, PlannedFeature, PlannedTicket } from './plan-model'
import type { Sources } from './plan-sources'
import type { ImportEntry } from './source'

type Unnumbered = { entry: ImportEntry; ticket: Omit<PlannedTicket, 'number'> }

/** Ein Wert von `order` als Zahl, sonst `undefined`. */
function orderOf(text: string): number | undefined {
  const number = text ? Number(text) : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

/** Die Nummer als Text mit mindestens zwei Stellen. */
export const ticketNumber = (number: number): string => String(number).padStart(2, '0')

function numbered(tickets: readonly Unnumbered[], sources: Sources, after: number) {
  const sorted = tickets
    .map((one) => ({ ...one, order: orderOf(sources.text(one.entry, sources.mapping.fields.order)) }))
    .sort(
      (a, b) =>
        (a.order ?? Infinity) - (b.order ?? Infinity) ||
        compareText(a.ticket.title.toLowerCase(), b.ticket.title.toLowerCase()) ||
        compareText(a.entry.path, b.entry.path)
    )
  return sorted.map((one, index) => ({ ...one, number: ticketNumber(after + index + 1) }))
}

function unnumbered(sources: Sources, entry: ImportEntry): Omit<PlannedTicket, 'number'> {
  const { fields } = sources.mapping
  const type = sources.text(entry, fields.type)
  const sourceId = fields.sourceId.map((key) => sources.text(entry, key)).find(Boolean)
  return {
    title: sources.title(entry),
    description: sources.text(entry, fields.description),
    ticketType: typeTarget(sources.mapping, type).ticketType ?? 'task',
    status: statusTarget(sources.mapping, sources.text(entry, fields.status)),
    ...(sourceId ? { sourceId } : {}),
    ...sources.source(entry)
  }
}

/**
 * Verteilt die Tickets auf ihre Features und nummeriert sie je Feature.
 * `rest`: das Feature „Ohne Feature“. „Teil von“ zeigt auf die neue Nummer
 * des obersten Ticket-Vorfahren oder, ist er schon importiert, auf seine
 * vorhandene im selben Ordner.
 */
export function placeTickets(
  sources: Sources,
  featureOf: ReadonlyMap<ImportEntry, PlannedFeature>,
  rest: PlannedFeature,
  existing: ImportExisting
): void {
  const groups = new Map<PlannedFeature, Unnumbered[]>()
  const topOf = new Map<ImportEntry, ImportEntry>()
  for (const entry of sources.ofLevel('ticket')) {
    const place = ticketPlace(entry, sources.parentOf, sources.levelOf)
    const feature = place.feature ? featureOf.get(place.feature) : undefined
    sources.settle(entry, feature ? 'ticket' : 'without-feature')
    if (place.topTicket) topOf.set(entry, place.topTicket)
    const group = groups.get(feature ?? rest) ?? []
    group.push({ entry, ticket: unnumbered(sources, entry) })
    groups.set(feature ?? rest, group)
  }
  const numberOf = new Map<ImportEntry, string>()
  const sorted = [...groups].map(([feature, group]) => {
    const after = feature.existing ? (existing.lastNumbers?.[feature.folder] ?? 0) : 0
    const tickets = numbered(group, sources, after)
    for (const { entry, number } of tickets) numberOf.set(entry, number)
    return { feature, tickets }
  })
  const earlier = (top: ImportEntry, folder: string): string | undefined => {
    const place = existing.places?.[top.path]
    return place?.folder === folder ? place.number : undefined
  }
  for (const { feature, tickets } of sorted) {
    feature.tickets = tickets.map(({ entry, ticket, number }) => {
      const top = topOf.get(entry)
      const partOf = top && (numberOf.get(top) ?? earlier(top, feature.folder))
      return { number, ...ticket, ...(partOf ? { partOf } : {}) }
    })
  }
}

/**
 * Die Tickets eines Features neu nummeriert, wenn beim Schreiben eine ihrer
 * Nummern schon vergeben ist (jemand legte inzwischen an): in derselben
 * Reihenfolge nach der höchsten vergebenen Nummer, „Teil von“ mit. Sonst bleiben sie.
 */
export function renumberTickets(tickets: readonly PlannedTicket[], used: readonly number[]): PlannedTicket[] {
  const taken = new Set(used)
  if (!tickets.some(({ number }) => taken.has(Number(number)))) return [...tickets]
  const after = Math.max(...used)
  const moved = new Map(tickets.map(({ number }, index) => [number, ticketNumber(after + index + 1)]))
  return tickets.map((ticket) => ({
    ...ticket,
    number: moved.get(ticket.number) ?? ticket.number,
    ...(ticket.partOf ? { partOf: moved.get(ticket.partOf) ?? ticket.partOf } : {})
  }))
}
