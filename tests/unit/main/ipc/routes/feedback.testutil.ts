/** Vom echten Router über das Fenstertor und die neun Handler bis zum Profil. Nur GitHub ist nachgebildet. */
import { vi } from 'vitest'
import { createAgentApiGate, createFeedbackService, type OperationHandler } from '@src/main/agent-api'
import { feedbackHandlers } from '@src/main/agent-api/feedback/handlers'
import { routeFeedback } from '@src/main/ipc/routes/feedback'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import { createLeave } from '@src/main/windows'
import type { AgentCall } from '@src/shared/agent-api/define-operation'
import { feedbackOperations } from '@src/shared/agent-api/operations/give-feedback'
import { feedback as api } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { attemptedAt, matches } from '../../agent-api/feedback-service.testutil'
import { author, feedbackProfile, fields, issue, valueOf } from '../../agent-api/feedback.testutil'

export const closed = { reason: 'feedback-closed' }
export const expired = { reason: 'expired' }

/** Nur der nächste Aufruf wartet auf sein Ziel. Eine neue Anmeldung darf ihn überholen. */
export function delayScope<Op extends AgentCall>(handler: OperationHandler<Op>) {
  const wait = deferred<void>()
  const scope = handler.scope
  handler.scope = async (request) => {
    handler.scope = scope
    await wait.promise
    return scope(request)
  }
  return wait.resolve
}

export function setup(profile = feedbackProfile(), store = profile.open()) {
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi
      .fn<FeedbackGitHub['create']>()
      .mockImplementation(async (_post, record) =>
        record(attemptedAt) ? { value: issue } : { reason: 'unavailable' }
      ),
    find: vi.fn<FeedbackGitHub['find']>().mockResolvedValue(matches(issue))
  }
  const feedback = createFeedbackService({
    github,
    store,
    text: ({ title, description }) => ({ title, body: description })
  })
  const handlers = feedbackHandlers({ feedback })
  const { forWindow: gate } = createAgentApiGate({
    operations: feedbackOperations,
    handlers,
    access: { check: vi.fn() }
  })
  const answer = vi.spyOn(gate, 'answer')
  const { scopeOf, endScopeOf } = createConnectionScopes(vi.fn())
  const leave = createLeave()
  const page = fakePage(1)
  const registry = { environmentOf: () => null }
  const quitting = vi.fn(() => false)
  const leavingPage = () => scopeOf(page).beginLeaving()
  const appFiles = { info: () => ({ version: '1.0.0', packaged: true, runtime: '1' }) }
  const routes = routeHarness((router) =>
    routeFeedback(router, { feedback, leave, quitting, appFiles }, { gate, registry, scopeOf })
  )
  async function begin() {
    const { registration } = valueOf(await routes.call(api.open, undefined, page))
    const draft = valueOf(await routes.call(api.save, { registration, sequence: 1, edit: { fields } }, page))
    return { registration, ref: refOf(draft) }
  }
  return {
    ...routes,
    github,
    page,
    leave,
    scopeOf,
    endScopeOf,
    quitting,
    leavingPage,
    begin,
    profile,
    store,
    handlers,
    answer,
    feedback
  }
}
