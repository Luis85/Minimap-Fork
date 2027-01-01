/**
 * Die Handler von „Ein Ticket ändern“ (workflow-board/72): je Art der Änderung einer, alle über den Dienst `board` und
 * damit auf demselben Weg wie Verschieben und Anlegen (`handlers.ts`). Hier steht nur, welche Änderung eine Eingabe meint
 * und wie ihre Ablehnungen heißen.
 */
import type * as v from 'valibot'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type * as ops from '../../../shared/agent-api/operations/change-a-ticket'
import type { ticketAt } from '../../../shared/agent-api/operations/work-with-the-board'
import type { BoardTicketChange, Ticket } from '../../../shared/workflow/model'
import { isOwner } from '../../../shared/agent-api/caller'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'
import { changedValue, onBoard, unchanged, type BoardRefusal } from './ticket-change'

export interface BoardChangeHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'board'>>
}

type TicketAt = { [Field in keyof typeof ticketAt]: v.InferOutput<(typeof ticketAt)[Field]> }

const GONE = { gone: 'criterion-not-found' } as const

export function boardChangeHandlers({ services }: BoardChangeHandlerParts) {
  /**
   * Ein Handler: `changeOf` macht aus der Eingabe die Änderung, `words` nennt ihre eigenen Ablehnungen. `forHuman`: An
   * einem solchen Ticket darf nur der Mensch sie; für andere heißt es, wie `words` ein geschlossenes nennt. Es zählt der
   * Stand, gegen den geschrieben wird.
   */
  function change<Op extends AgentCall, Reason extends (keyof Op['reasons'] & string) | 'outside-scope' = never>(
    changeOf: (input: v.InferOutput<Op['input']>) => BoardTicketChange,
    words: Readonly<Partial<Record<BoardRefusal, Reason>>> = {},
    forHuman: (ticket: Ticket) => boolean = () => false
  ) {
    return {
      scope: callerScope,
      run: ({ caller, scope: { environment }, input }) =>
        services.use('board', { caller, environment }, async (tickets) => {
          const { ticket, revision } = input as TicketAt
          const found = await onBoard(tickets, environment, ticket)
          if (!found) return { reason: 'not-found' }
          let declined = false
          const result = await tickets.update(environment, found.path, revision, changeOf(input), (current) => {
            declined = !isOwner(caller) && forHuman(current)
            return !declined
          })
          if (declined) return unchanged({ kind: 'refused', reason: 'closed' }, words)
          if (result.kind !== 'saved') return unchanged(result, words)
          return changedValue(result.ticket, await tickets.config(environment), found.worktreesKnown)
        })
    } as OperationHandler<Op>
  }

  return {
    'board.check-criterion': change<typeof ops.boardCheckCriterion, 'criterion-not-found'>(
      ({ index, label, checked }) => ({ kind: 'criterion', index, label, checked }),
      GONE
    ),
    'board.remove-criterion': change<typeof ops.boardRemoveCriterion, 'criterion-not-found'>(
      ({ index, label }) => ({ kind: 'removeCriterion', index, label }),
      GONE
    ),
    'board.plan-criterion': change<typeof ops.boardPlanCriterion, 'criterion-not-found'>(
      ({ index, label, plan }) => ({ kind: 'criterionPlan', index, label, plan }),
      GONE
    ),
    'board.add-criterion': change<typeof ops.boardAddCriterion>(({ label, plan }) => ({
      ...{ kind: 'addCriterion', label, plan }
    })),
    'board.resolve-ticket': change<typeof ops.boardResolveTicket, 'blockers-open' | 'criteria-open' | 'ticket-closed'>(
      () => ({ kind: 'resolve' }),
      { blocked: 'blockers-open', criteria: 'criteria-open', closed: 'ticket-closed' },
      // `wontfix` nimmt nur der Mensch zurück: Geschlossen gälte es als erledigt und gäbe abhängige Tickets frei.
      ({ status }) => status === 'wontfix'
    ),
    'board.reopen-ticket': change<typeof ops.boardReopenTicket>(() => ({ kind: 'reopen' })),
    'board.archive-ticket': change<typeof ops.boardArchiveTicket>(() => ({ kind: 'archive' })),
    'board.restore-ticket': change<typeof ops.boardRestoreTicket>(() => ({ kind: 'restore' })),
    'board.add-reference': change<
      typeof ops.boardAddReference,
      'outside-scope' | 'unsupported' | 'too-many-references'
    >(({ path }) => ({ kind: 'addReference', path }), {
      outside: 'outside-scope',
      unsupported: 'unsupported',
      limit: 'too-many-references'
    }),
    'board.remove-reference': change<typeof ops.boardRemoveReference>(({ path }) => ({
      kind: 'removeReference',
      path
    })),
    'board.link-session': change<typeof ops.boardLinkSession>(({ session, column, linked }) => ({
      ...{ kind: 'linkSession', sessionId: session, stage: column, linked }
    })),
    'board.unlink-session': change<typeof ops.boardUnlinkSession>(({ sessions }) => ({
      ...{ kind: 'unlinkSession', sessionIds: sessions }
    })),
    'board.set-status': change<typeof ops.boardSetStatus, 'ticket-closed' | 'feature-sunset'>(
      ({ status }) => ({ kind: 'status', status }),
      { closed: 'ticket-closed', sunset: 'feature-sunset' }
    )
  } as const
}
