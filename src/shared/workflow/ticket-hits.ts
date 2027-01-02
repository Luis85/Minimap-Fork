/**
 * Epics, Features und Tickets in der Suche (suche/03, Q12, Q25), am Rechner und auf dem Handy. Eine Zahl allein sucht die
 * Nummer: `42` trifft Ticket 42 in jedem Feature. Geschlossene Tickets stehen hinten, archivierte fehlen wie auf dem Board.
 */
import { isArchived, isClosed } from './board'
import type { Feature, Ticket, WorkflowEpic } from './model'
import { queryPieces } from '../search/fuzzy'
import { fadedLast, rankByMatch, type TextPart } from '../search/match'

export interface TicketSearchBoard {
  epics: readonly Pick<WorkflowEpic, 'id' | 'title'>[]
  features: readonly Pick<Feature, 'id' | 'title'>[]
  tickets: readonly Pick<Ticket, 'path' | 'feature' | 'number' | 'title' | 'status'>[]
}

export interface TicketItem {
  kind: 'epic' | 'feature' | 'ticket'
  /** Pfad des Tickets, sonst die ID. */
  key: string
  title: string
  /** Beim Ticket seine Nummer und der Titel seines Features. */
  ticket?: { number: string; feature: string }
  /** Ein geschlossenes Ticket. */
  faded?: boolean
}

export function ticketItems({ epics, features, tickets }: TicketSearchBoard): TicketItem[] {
  const featureTitle = new Map(features.map(({ id, title }) => [id, title]))
  return [
    ...epics.map(({ id, title }) => ({ kind: 'epic' as const, key: id, title })),
    ...features.map(({ id, title }) => ({ kind: 'feature' as const, key: id, title })),
    ...tickets
      .filter((ticket) => !isArchived(ticket))
      .map((ticket) => ({
        kind: 'ticket' as const,
        key: ticket.path,
        title: ticket.title,
        ticket: { number: ticket.number, feature: featureTitle.get(ticket.feature) ?? ticket.feature },
        faded: isClosed(ticket) || ticket.status === 'wontfix'
      }))
  ]
}

export interface TicketHit extends TicketItem {
  parts: readonly TextPart[]
  /** Die Eingabe traf die Nummer, nicht den Titel. */
  byNumber: boolean
}

const isNumber = (query: string): boolean => /^\d+$/.test(query)

/** Die besten zuerst; ohne Eingabe alle in der Folge des Boards. */
export function findTickets(items: readonly TicketItem[], query: string): TicketHit[] {
  if (isNumber(query))
    return fadedLast(
      items
        .filter(({ ticket }) => ticket && Number(ticket.number) === Number(query))
        .map((item) => ({ ...item, parts: [{ text: item.title, match: false }], byNumber: true }))
    )
  const ranked = rankByMatch(items, ({ title }) => title, queryPieces(query))
  return fadedLast(ranked.map(({ item, match }) => ({ ...item, parts: match.parts, byNumber: false })))
}
