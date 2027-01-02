/**
 * Die Handler der Operationen `pull-requests.*` (git/14) über den Diensten aus `src/main/pull-requests/`; hier steht nur die
 * Form der Antwort. Fenster, CLI und Agenten kommen alle durch das Tor hierher.
 */
import type { AgentCall } from '../../../../shared/agent-api/define-operation'
import { isOwner, type CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import {
  pullRequestsInspect,
  pullRequestsList,
  pullRequestsWorkflowLogs,
  pullRequestsWorkflowRuns,
  type pullRequestOperations
} from '../../../../shared/plugins/pull-requests/operations'
import type { createPullRequestClaims, createPullRequests, ReadingReason } from '../../../pull-requests'
import type { HandlersOf } from '../core-operations'
import type { PullRequestStreams } from './streams'
import type { LinkTickets } from './ticket-links'

export interface PullRequestHandlerParts {
  readingFor: ReturnType<typeof createPullRequests>['readingFor']
  claims: Pick<ReturnType<typeof createPullRequestClaims>, 'look' | 'read'>
  streams: Pick<PullRequestStreams, 'watched' | 'claims'>
  linkTickets: LinkTickets
}

type Reasons<Op extends AgentCall> = keyof Op['reasons'] & string

/** Der Wert oder ein Grund, den die Operation nennt; einen anderen gibt der Dienst beim Lesen nicht, sonst `unavailable`. */
function said<Op extends AgentCall, T>(
  { reasons }: Op,
  answer: { value: T } | { reason: ReadingReason }
): { ok: true; value: T } | { reason: Reasons<Op> | 'outside-scope' | 'unavailable' } {
  if (!('reason' in answer)) return { ok: true, value: answer.value }
  const { reason } = answer
  if (reason === 'outside-scope') return { reason }
  return { reason: Object.hasOwn(reasons, reason) ? (reason as Reasons<Op>) : 'unavailable' }
}

/** Das Ziel jeder Frage: die Umgebung des Aufrufers, ohne Fenster. */
const scope = async ({ caller: { environment } }: { caller: CallerInEnvironment }) => ({
  environment,
  pageIncluded: true
})

export function pullRequestHandlers(parts: PullRequestHandlerParts): HandlersOf<typeof pullRequestOperations> {
  const { claims, streams, linkTickets } = parts
  const reading = (call: { caller: CallerInEnvironment; scope: { environment: AbsolutePath } }) =>
    parts.readingFor(call.scope.environment, call.caller)
  return {
    'pull-requests.list': { scope, run: async (call) => said(pullRequestsList, await reading(call).list()) },
    'pull-requests.inspect': {
      scope,
      async run(call) {
        const { id, local = false } = call.input
        return said(pullRequestsInspect, await reading(call).inspect(id, local, call.signal))
      }
    },
    'pull-requests.workflow-runs': {
      scope,
      run: async (call) => said(pullRequestsWorkflowRuns, await reading(call).runs(call.input, call.signal))
    },
    'pull-requests.workflow-logs': {
      scope,
      run: async (call) => said(pullRequestsWorkflowLogs, await reading(call).logs(call.input, call.signal))
    },
    'pull-requests.claim': {
      scope,
      async run(call) {
        const { caller, input, signal } = call
        const { environment } = call.scope
        // Der Dienst fragt nur GitHub, aber über das `origin` dieses Ordners.
        if (await reading(call).shut()) return { reason: 'outside-scope' }
        // Nur was der Mensch nachsieht, gilt danach auch für die Autopiloten.
        const answer = await (isOwner(caller) ? claims.read : claims.look)(environment, input, signal)
        return 'reason' in answer ? answer : { ok: true, value: { claim: answer.value } }
      }
    },
    'pull-requests.link-tickets': {
      scope,
      async run({ caller, input, scope: { environment } }) {
        const answer = await linkTickets(environment, caller, input.changes)
        return 'reason' in answer ? answer : { ok: true, value: { results: answer.value } }
      }
    },
    'pull-requests.watch-state': {
      scope,
      open: async ({ scope: { environment } }) => streams.watched(environment)
    },
    'pull-requests.watch-claims': {
      scope,
      open: async ({ caller, scope: { environment } }) => streams.claims(environment, caller)
    }
  }
}
