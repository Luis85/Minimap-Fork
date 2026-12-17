/** Ereignisse des Boards (erweiterungen/14): Ursprung sind die Schreiber der Tickets (`main/workflow/write-ticket.ts`). */
import * as v from 'valibot'
import { COLUMN_ID } from '../../workflow/config'
import { entry } from '../values'
import { coreEvent, environment } from './define'

/** Eine Spalte des Boards nach ihrer ID aus der Konfiguration. */
export const columnId = v.pipe(v.string(), v.regex(COLUMN_ID), v.brand('ColumnId'))

export const ticketEvents = [
  coreEvent('ticket.created', 'Die App hat ein Ticket angelegt.', { environment, ticket: entry }),
  coreEvent('ticket.moved', 'Die App hat ein Ticket geändert, und es steht jetzt in einer anderen Spalte.', {
    environment,
    ticket: entry,
    from: columnId,
    to: columnId
  })
] as const
