/**
 * Die Handler von „Über Tickets entscheiden“ (workflow-board/86) über die Dienste `boardDecisions`, `quickAcceptance` und
 * `boardFeatures` der geprüften Umgebung. Hier steht nur, wie Eingaben und Ablehnungen heißen; dass nur der Mensch sie
 * auslöst, entscheidet das Tor am Merkmal der Operation (`callers: 'human'`).
 */
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type * as ops from '../../../shared/agent-api/operations/decide-about-tickets'
import type { EntryPath } from '../../../shared/brands'
import type { Ticket, TicketWriteResult } from '../../../shared/workflow/model'
import { listedPath } from '../../../shared/workflow/paths'
import type { BoardDecisions, Decided } from '../../ports/board-decisions'
import type { BoardFeatures } from '../../ports/board-features'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'
import { featureChange } from './feature-handlers'
import { unchanged } from './ticket-change'

export interface BoardDecisionHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardDecisions' | 'boardFeatures' | 'quickAcceptance'>>
}

const outside = { reason: 'outside-scope' } as const

/** Die Gründe der Operationen je Ablehnung des Boards; `gone`: Notizen, Übergabe oder Bericht sind andere. */
const WORDS = {
  blocked: 'blockers-open',
  closed: 'ticket-closed',
  column: 'not-in-review',
  sunset: 'feature-sunset',
  limit: 'too-large',
  gone: 'review-changed',
  outside: 'outside-scope'
} as const
/** Ein übernommenes Urteil lässt das Ticket offen, also zählen offene Blocker nicht. */
const { blocked: _blocked, ...ADOPTION_WORDS } = WORDS

const written = ({ path, status, hash }: Ticket) => ({ ticket: path, status, revision: hash })
const adopted = (result: TicketWriteResult) =>
  result.kind === 'saved' ? { ok: true as const, value: written(result.ticket) } : unchanged(result, ADOPTION_WORDS)

/** Warum die Entscheidung nicht galt; der genauere Grund geht dem allgemeinen vor. */
function decided({ write, handedOff, revisionChanged, chatPending }: Decided) {
  if (write.kind === 'saved') return { ok: true as const, value: { ...written(write.ticket), handedOff } }
  if (revisionChanged) return { reason: 'code-changed' as const }
  if (chatPending) return { reason: 'chat-pending' as const }
  return unchanged(write, WORDS)
}

/** Der Pfad, wenn er so geschrieben ist wie auf dem Board: Unter einer anderen Schreibweise fehlten Notizen und Rückgaben. */
const exactly = (ticket: string): EntryPath | undefined => {
  const path = listedPath(ticket)
  return path === ticket ? path : undefined
}

export function boardDecisionHandlers({ services }: BoardDecisionHandlerParts) {
  type Input<Op extends AgentCall> = Parameters<OperationHandler<Op>['run']>[0]['input']
  type Answer<Op extends AgentCall> = Promise<Awaited<ReturnType<OperationHandler<Op>['run']>>>

  /** Ein Handler über den Entscheidungen der geprüften Umgebung, für ein Ticket in genau dieser Schreibweise. */
  const over = <Op extends AgentCall>(
    run: (
      decisions: BoardDecisions,
      input: Input<Op> & { path: EntryPath },
      asked: { signal: AbortSignal }
    ) => Answer<Op>
  ): OperationHandler<Op> => ({
    scope: callerScope,
    run: async ({ caller, scope: { environment }, input, signal }) => {
      const path = exactly((input as { ticket: string }).ticket)
      if (path === undefined) return outside
      return services.use('boardDecisions', { caller, environment }, (decisions) =>
        run(decisions, { ...(input as Input<Op> & object), path } as Input<Op> & { path: EntryPath }, { signal })
      )
    }
  })

  const quickAccept: OperationHandler<typeof ops.boardQuickAcceptTicket> = {
    scope: callerScope,
    run: async ({ caller, scope: { environment }, input, signal }) => {
      const { ticket, revision, worktree, head, runs } = input
      const path = exactly(ticket)
      if (path === undefined) return outside
      const target = { caller, environment }
      const request = { path, hash: revision, worktree, head, runs }
      const reply = await services.use('quickAcceptance', target, (quick) =>
        services.use('boardDecisions', target, (decisions) =>
          decisions.acceptQuickly(request, quick.accept, { signal })
        )
      )
      if ('ticket' in reply) {
        const { token, expiresAt } = reply
        return { ok: true, value: { ...written(reply.ticket), token, expiresAt } }
      }
      switch (reply.reason) {
        case 'confirm':
          return { reason: 'not-verified' }
        case 'changed':
          return { reason: 'revision-changed' }
        case 'failed':
          return { reason: 'write-failed' }
        case 'environment-not-open':
        case 'extension-off':
          return { reason: reply.reason }
      }
    }
  }

  /** Setzt eine Marke; die Antwort nennt je Feature den neuen Stand oder warum es blieb, wie es war. */
  const mark = <Op extends typeof ops.boardSetFeatureAutopilot | typeof ops.boardSetFeatureFastlane>(
    run: (features: BoardFeatures, input: Input<Op>) => ReturnType<BoardFeatures['mark']>
  ) =>
    ({
      scope: callerScope,
      run: ({ caller, scope: { environment }, input }) =>
        services.use('boardFeatures', { caller, environment }, async (features) => ({
          ok: true as const,
          value: { features: (await run(features, input as Input<Op>)).map(featureChange) }
        }))
    }) as OperationHandler<Op>

  const setIndependentReview: OperationHandler<typeof ops.boardSetIndependentReview> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('boardDecisions', { caller, environment }, async (decisions) => {
        const reply = decisions.setIndependentReview(input.enabled)
        if (!('reason' in reply)) return { ok: true, value: reply }
        return { reason: reply.reason === 'unreadable' ? 'switch-unreadable' : 'write-failed' }
      })
  }

  return {
    'board.decide-ticket': over<typeof ops.boardDecideTicket>(
      async (decisions, { path, revision, notes, action, confirmed, review }, asked) =>
        decided(await decisions.decide({ path, hash: revision, notes, action, confirmed, review }, asked))
    ),
    'board.quick-accept-ticket': quickAccept,
    'board.adopt-independent-review': over<typeof ops.boardAdoptIndependentReview>(
      async (decisions, { path, revision, session, reviewed }, asked) =>
        adopted(await decisions.adoptReview({ path, hash: revision, sessionId: session, revision: reviewed }, asked))
    ),
    'board.set-feature-autopilot': mark<typeof ops.boardSetFeatureAutopilot>(
      (features, { autopilot, features: named = [], epic }) =>
        features.mark('autopilot', autopilot, epic === undefined ? { features: named } : { epic })
    ),
    'board.set-feature-fastlane': mark<typeof ops.boardSetFeatureFastlane>((features, { fastlane, features: named }) =>
      features.mark('fastlane', fastlane, { features: named })
    ),
    'board.set-independent-review': setIndependentReview
  } as const
}
