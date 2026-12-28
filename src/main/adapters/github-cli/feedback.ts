/** Rückmeldungen zu Minimap über das aktuell angemeldete Konto der GitHub-CLI (release/08). */
import * as v from 'valibot'
import { feedbackAccount, type FeedbackAccount } from '../../../shared/feedback'
import type { FeedbackGitHub, FeedbackReply } from '../../ports/feedback-github'
import type { GhProgram } from './command'
import { findIssue, issueLink } from './feedback-issues'
import { feedbackRequests } from './feedback-process'

const user = v.object(feedbackAccount.entries)

/** Ein vorgegebenes Programm ersetzt die feste Suche nach gh vollständig. */
export function createFeedbackGitHub(program?: GhProgram): FeedbackGitHub {
  const requests = feedbackRequests(program)
  async function account(signal?: AbortSignal): Promise<FeedbackReply<FeedbackAccount>> {
    const reply = await requests.read('user', signal)
    if ('reason' in reply) return reply
    const parsed = v.safeParse(user, reply.value)
    return parsed.success ? { value: parsed.output } : { reason: 'unavailable' }
  }
  async function check(author: FeedbackAccount, signal?: AbortSignal) {
    const fresh = await account(signal)
    if ('reason' in fresh) return fresh
    if (fresh.value.id !== author.id || fresh.value.login !== author.login)
      return { reason: 'account-changed' } as const
    return
  }

  return {
    account,
    async create(post, signal) {
      const refused = await check(post.author, signal)
      if (refused) return refused
      const reply = await requests.send(post, signal)
      if ('reason' in reply) return reply
      const link = v.safeParse(issueLink, reply.value)
      return link.success ? { value: link.output } : { reason: 'unclear' }
    },
    async find(post, signal) {
      const refused = await check(post.author, signal)
      if (refused) return refused
      return findIssue(post, (path) => requests.read(path, signal))
    }
  }
}
