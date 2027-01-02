/**
 * Anwendungsfall „Die Tickets ordnen“ (workflow-board/101, ADR 0074): die Folge einzelner Tickets lesen und ändern, für
 * Fenster und CLI gleich. Ändern verlangt dieselbe Stufe wie die Rangfolge der Features (`board.save-config`). Rein.
 */
import * as v from 'valibot'
import { MAX_ORDERED_TICKETS, TICKET_ENTRY } from '../../workflow/ticket-order'
import { COMMON_REASONS, defineOperation } from '../define-operation'
import { BOARD_REASONS } from './work-with-the-board'

const common = { useCase: 'order-the-tickets', needsApp: true } as const
const tickets = v.array(v.string())

export const boardTicketOrder = defineOperation({
  ...common,
  id: 'board.ticket-order',
  access: 'see',
  effect: 'read',
  input: v.strictObject({}),
  output: v.strictObject({
    tickets,
    revision: v.string(),
    /** Warum gerade keine Folge gilt; `null`: Es gilt `tickets`, auch leer. */
    problem: v.nullable(v.picklist(['invalid', 'version']))
  }),
  reasons: {},
  description:
    'The order of single tickets across all features, first one first, each as "area/NN". The Autopilot takes these ' +
    'first; all other tickets follow by epic, feature and number. It says what comes first, never who works on it, and ' +
    'can name tickets that are done or gone; skip them. It always comes from .minimap/ticket-order.json of the main ' +
    'folder, never from a worktree. "revision" is what board.order-tickets needs. "problem": the file cannot be read ' +
    '(invalid) or comes from a newer Minimap (version); then no order applies and nobody can change it here.'
})

export const boardOrderTickets = defineOperation({
  ...common,
  id: 'board.order-tickets',
  access: 'control',
  effect: 'write',
  input: v.strictObject({
    tickets: v.pipe(v.array(v.pipe(v.string(), v.regex(TICKET_ENTRY))), v.maxLength(MAX_ORDERED_TICKETS)),
    revision: v.pipe(v.string(), v.maxLength(128))
  }),
  output: v.strictObject({ tickets, dropped: tickets, revision: v.string() }),
  reasons: {
    'revision-changed': COMMON_REASONS['revision-changed'],
    'order-unreadable': 'other',
    'write-failed': BOARD_REASONS['write-failed']
  },
  description:
    'Puts single tickets in order across all features. Read the order with board.ticket-order, change it and send the ' +
    'whole list "tickets" ("area/NN", first one first) with that "revision"; a ticket you leave out is no longer ' +
    'ordered. Tickets that are done, archived or missing are not saved and come back in "dropped". It is saved to ' +
    '.minimap/ticket-order.json in the main folder and not committed. If you build tickets, never use this to claim ' +
    'one. revision-changed: someone changed the order, nothing was written; read it again. order-unreadable: the file ' +
    'cannot be read or comes from a newer Minimap and stays as it is. outside-scope: its place leads out of the ' +
    'environment. write-failed: it could not be saved; "file" in "detail" says why.',
  example: { tickets: ['checkout/04', 'search/12'], revision: 'none' }
})

export const TICKET_ORDER_OPERATIONS = [boardTicketOrder, boardOrderTickets] as const
