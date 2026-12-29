/** Rückmeldungen zu Minimap über das aktuell angemeldete Konto der GitHub-CLI (release/08). */
import * as v from 'valibot'
import { feedbackAccount, type FeedbackAccount } from '../../../shared/feedback'
import type { FeedbackFailure, FeedbackGitHub, FeedbackReply } from '../../ports/feedback-github'
import type { GhProgram } from './command'
import { findIssue, issueLink } from './feedback-issues'
import { feedbackRequests } from './feedback-process'

const user = v.object(feedbackAccount.entries)
const posted = v.object({ user })

function sameAccount(expected: FeedbackAccount, actual: FeedbackAccount) {
  return expected.id === actual.id && expected.login === actual.login
}

/** Ein vorgegebenes Programm ersetzt die feste Suche nach gh vollständig. */
export function createFeedbackGitHub(program?: GhProgram): FeedbackGitHub {
  const requests = feedbackRequests(program)
  async function account(
    include: boolean,
    signal?: AbortSignal
  ): Promise<{ value: FeedbackAccount; at?: number } | { reason: FeedbackFailure }> {
    const reply = await requests.user(include, signal)
    if ('reason' in reply) return reply
    const parsed = v.safeParse(user, reply.value)
    if (!parsed.success) return { reason: 'unavailable' } as const
    return { ...reply, value: parsed.output }
  }
  async function check(
    author: FeedbackAccount,
    operation: 'read' | 'write',
    signal?: AbortSignal
  ): Promise<FeedbackReply<number | undefined>> {
    const fresh = await account(true, signal)
    if ('reason' in fresh) return fresh
    // Die ID bleibt bei einer Umbenennung stabil. Der Versand setzt auch den angezeigten Login voraus.
    if (fresh.value.id !== author.id || (operation === 'write' && fresh.value.login !== author.login))
      return { reason: 'account-changed' } as const
    return { value: fresh.at }
  }

  return {
    account: (signal) => account(false, signal),
    async create(post, record, signal) {
      const checked = await check(post.author, 'write', signal)
      if ('reason' in checked) return checked
      if (signal?.aborted) return { reason: 'unavailable' }
      if (checked.value === undefined) return { reason: 'feedback-send-clock' }
      try {
        if (record(checked.value) !== true) return { reason: 'unavailable' }
      } catch {
        return { reason: 'unavailable' }
      }
      // Auch ein Abbruch beim Speichern verhindert noch den Start des POST.
      const reply = await requests.send(post, signal)
      if ('reason' in reply) return reply
      const link = v.safeParse(issueLink, reply.value)
      if (!link.success) return { reason: 'unclear' }
      // Zwischen Kontoabfrage und POST kann das Konto wechseln. Das bestätigte Issue bleibt veröffentlicht.
      const actual = v.safeParse(posted, reply.value)
      if (actual.success && !sameAccount(post.author, actual.output.user))
        return { value: link.output, postedBy: actual.output.user }
      return { value: link.output }
    },
    async find(post, attemptedAt, external) {
      // Die Kontoprüfung, beide Durchgänge und alle Seitenwechsel teilen dieselbe Frist.
      const deadline = AbortSignal.timeout(100_000)
      const signal = external ? AbortSignal.any([external, deadline]) : deadline
      const checked = await check(post.author, 'read', signal)
      if ('reason' in checked) return checked
      const checkedAt = checked.value
      let checkedUntil = checkedAt
      // Nur eine lückenlose Zeitfolge ab der Kontoprüfung zählt, auch über einen Wechsel der Seitengröße hinweg.
      async function read(path: string) {
        const page = await requests.page(path, signal)
        if ('value' in page && checkedUntil !== undefined) {
          checkedUntil = page.at !== undefined && page.at >= checkedUntil ? page.at : undefined
        }
        return page
      }
      const found = await findIssue(post, read, attemptedAt)
      if (signal.aborted) return { reason: 'unavailable' }
      if (checkedAt === undefined || checkedUntil === undefined || !('value' in found || 'candidates' in found))
        return found
      return { ...found, checkedAt, ...(checkedUntil > checkedAt && { checkedUntil }) }
    }
  }
}
