/**
 * Die Handler von „Die Tickets ordnen“ (workflow-board/101), über den Dienst `board` der geprüften Umgebung. Hier steht
 * nur, wie Antworten und Ablehnungen heißen.
 */
import type { boardOrderTickets, boardTicketOrder } from '../../../shared/agent-api/operations/order-the-tickets'
import type { OrderSave } from '../../ports/board-tickets'
import { callerScope, type OperationHandler } from '../gate'
import type { BoardHandlerParts } from './handlers'

const REFUSED = { changed: 'revision-changed', unreadable: 'order-unreadable', refused: 'outside-scope' } as const

/** Warum die Folge blieb, wie sie ist. */
function unsaved(result: Exclude<OrderSave, { kind: 'saved' }>) {
  if (result.kind !== 'failed') return { reason: REFUSED[result.kind] }
  const { reason, entry } = result
  return { reason: 'write-failed' as const, detail: { file: { reason, entry } } }
}

export function boardOrderHandlers({ services }: BoardHandlerParts) {
  const read: OperationHandler<typeof boardTicketOrder> = {
    scope: callerScope,
    run: ({ caller, scope: { environment } }) =>
      services.use('board', { caller, environment }, async (board) => {
        const { tickets, revision, problem = null } = await board.order(environment)
        return { ok: true, value: { tickets, revision, problem } }
      })
  }
  const save: OperationHandler<typeof boardOrderTickets> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input: { tickets, revision } }) =>
      services.use('board', { caller, environment }, async (board) => {
        const result = await board.saveOrder(environment, tickets, revision)
        return result.kind === 'saved'
          ? { ok: true, value: { ...result.order, dropped: result.dropped } }
          : unsaved(result)
      })
  }
  return { 'board.ticket-order': read, 'board.order-tickets': save } as const
}
