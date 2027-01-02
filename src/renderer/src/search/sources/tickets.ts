/**
 * Die Quelle „Tickets“ (suche/03, Q12, Q25): Epics, Features und Tickets des
 * offenen Ordners. Eine Zahl allein (auch nach `#`) sucht die Nummer: `#42` trifft
 * Ticket 42 in jedem Feature. Geschlossene Tickets stehen hinten und sind
 * gekennzeichnet; archivierte fehlen wie auf dem Board.
 */
import {
  findTickets,
  ticketItems,
  type TicketItem,
  type TicketSearchBoard
} from '../../../../shared/workflow/ticket-hits'
import type { Messages } from '../../../../shared/i18n'
import type { SearchIcon } from '../../../../shared/search-icon'
import type { SearchHit, SearchSource } from '../app-search'
import { endedHit } from './ranked'

export interface TicketSearchData extends TicketSearchBoard {
  messages: Messages
}

interface TicketSourceInput {
  read(): TicketSearchData
  /** Wie ein Klick: das Ticket in den Ticket-Details, das Feature im Board, das Epic auf seiner Seite. */
  open: { ticket(path: string): void; feature(id: string): void; epic(id: string): void }
}

const ICONS: Record<TicketItem['kind'], SearchIcon> = { epic: 'layers', feature: 'board', ticket: 'ticket' }

const hitId = ({ kind, key }: Pick<TicketItem, 'kind' | 'key'>): string => `${kind}:${key}`

function contextOf({ kind, ticket }: TicketItem, { hit }: Messages['search']): string {
  if (ticket) return ticket.feature
  return kind === 'epic' ? hit.epic : hit.feature
}

export function ticketSource(input: TicketSourceInput): SearchSource {
  return {
    id: 'tickets',
    search(query) {
      const data = input.read()
      return findTickets(ticketItems(data), query).map((item): SearchHit => ({
        id: hitId(item),
        source: 'tickets',
        parts: item.parts,
        ...(item.ticket && { number: { text: `#${item.ticket.number}`, match: item.byNumber } }),
        icon: ICONS[item.kind],
        context: contextOf(item, data.messages.search),
        ...(item.faded && endedHit(data.messages.search.hit.closed))
      }))
    },
    open(hit) {
      const item = ticketItems(input.read()).find((one) => hitId(one) === hit.id)
      if (item) input.open[item.kind](item.key)
    }
  }
}
