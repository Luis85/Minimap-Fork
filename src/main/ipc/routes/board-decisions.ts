/**
 * Was der Mensch am Fenster über Tickets entscheidet (workflow-board/86): je Eintrag eine Operation aus
 * `decide-about-tickets.ts` am Tor, mit der Antwortform, die die Oberfläche kennt. Alle nimmt das Tor nur vom Fenster an.
 *
 * Die Operationen nennen ein Ticket nur mit Pfad, Status und Stand. Das Fenster setzt es gleich auf seine Karte und liest
 * es dafür danach aus `board.watch`.
 */
import type * as v from 'valibot'
import * as ops from '../../../shared/agent-api/operations/decide-about-tickets'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import type { workflow } from '../../../shared/contract/workflow'
import type { OutputOf } from '../../../shared/contract/define'
import { fileProblem } from '../../../shared/file-problem'
import type { FeatureMarkWrite, TicketWriteResult } from '../../../shared/workflow/model'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { ticketInWindow } from './board-changes'
import { markWrites } from './board-features'
import { askExplained, askOperation } from './gate-answers'

type Requests = Pick<
  typeof workflow,
  'decide' | 'quickAccept' | 'adoptReview' | 'setFeatureAutopilot' | 'setFeatureFastlane' | 'setIndependentReview'
>
type Input<Name extends keyof Requests> = v.InferOutput<Requests[Name]['input']>
type Answer<Name extends keyof Requests> = Promise<OutputOf<Requests[Name]>>
type Refusal = Extract<TicketWriteResult, { kind: 'refused' }>['reason']

/** Die Gründe der Operationen in den Worten der Oberfläche. `code-changed` und `chat-pending` nennt sie daneben genauer. */
const REFUSALS: Readonly<Record<string, Refusal>> = {
  'blockers-open': 'blocked',
  'ticket-closed': 'closed',
  'not-in-review': 'column',
  'feature-sunset': 'sunset',
  'too-large': 'limit',
  'review-changed': 'gone',
  'code-changed': 'gone',
  'chat-pending': 'gone',
  'outside-scope': 'outside'
}
const QUICK_WORDS = { 'not-verified': 'confirm', 'revision-changed': 'changed', 'write-failed': 'failed' } as const

export function boardDecisionRoutes(operations: AgentOperationParts) {
  const decide = askExplained(operations, ops.boardDecideTicket)
  const quickAccept = askOperation(operations, ops.boardQuickAcceptTicket)
  const adopt = askExplained(operations, ops.boardAdoptIndependentReview)
  const autopilotMark = askOperation(operations, ops.boardSetFeatureAutopilot)
  const fastlaneMark = askOperation(operations, ops.boardSetFeatureFastlane)
  const setReview = askOperation(operations, ops.boardSetIndependentReview)
  const ticketNow = ticketInWindow(operations)

  /** Wie es mit dem Ticket ausging, in der Form des Fensters. */
  async function outcome(
    path: string,
    answer: { value: unknown } | { reason: string; detail: RefusalDetail | undefined },
    sender: WindowConnection
  ): Promise<TicketWriteResult> {
    if ('value' in answer) {
      const ticket = await ticketNow(path, sender)
      return ticket ? { kind: 'saved', ticket } : { kind: 'changed' }
    }
    const { reason, detail } = answer
    if (reason === 'revision-changed') return { kind: 'changed', ticket: await ticketNow(path, sender) }
    if (reason === 'not-found') return { kind: 'failed', ...fileProblem('missing', path) }
    const refused = REFUSALS[reason]
    return refused
      ? { kind: 'refused', reason: refused }
      : { kind: 'failed', ...(detail?.file ?? fileProblem('failed', path)) }
  }

  return {
    async decide({ path, hash, ...decision }: Input<'decide'>, sender: WindowConnection): Answer<'decide'> {
      const answer = await decide({ ...decision, ticket: path, revision: hash }, sender)
      const write = await outcome(path, answer, sender)
      if ('value' in answer) return { write, handedOff: answer.value.handedOff }
      const { reason } = answer
      return {
        ...{ write, handedOff: false },
        ...(reason === 'code-changed' && { revisionChanged: true }),
        ...(reason === 'chat-pending' && { chatPending: true })
      }
    },
    async quickAccept({ path, hash, ...shown }: Input<'quickAccept'>, sender: WindowConnection): Answer<'quickAccept'> {
      const answer = await quickAccept({ ...shown, ticket: path, revision: hash }, sender)
      if ('reason' in answer) return { reason: QUICK_WORDS[answer.reason] }
      const ticket = await ticketNow(path, sender)
      const { token, expiresAt } = answer
      return ticket ? { ticket, token, expiresAt } : { reason: 'changed' }
    },
    async adoptReview(
      { path, hash, sessionId, revision }: Input<'adoptReview'>,
      sender: WindowConnection
    ): Answer<'adoptReview'> {
      const input = { ticket: path, revision: hash, session: sessionId, reviewed: revision }
      return outcome(path, await adopt(input, sender), sender)
    },
    async setFeatureAutopilot(
      input: Input<'setFeatureAutopilot'>,
      sender: WindowConnection
    ): Promise<FeatureMarkWrite[]> {
      if ('features' in input && input.features.length === 0) return []
      return markWrites((await autopilotMark(input, sender)).features)
    },
    async setFeatureFastlane(
      input: Input<'setFeatureFastlane'>,
      sender: WindowConnection
    ): Promise<FeatureMarkWrite[]> {
      if (input.features.length === 0) return []
      return markWrites((await fastlaneMark(input, sender)).features)
    },
    async setIndependentReview(
      enabled: Input<'setIndependentReview'>,
      sender: WindowConnection
    ): Answer<'setIndependentReview'> {
      const answer = await setReview({ enabled }, sender)
      if (!('reason' in answer)) return answer
      return { reason: answer.reason === 'switch-unreadable' ? 'unreadable' : 'unsaved' }
    }
  }
}
