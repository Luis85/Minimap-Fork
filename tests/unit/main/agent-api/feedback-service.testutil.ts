/** Der echte Feedbackdienst mit wiederöffnbarem Profil, zwei Fenstern und nachgebildetem GitHub. */
import * as v from 'valibot'
import { expect, vi } from 'vitest'
import { createFeedbackService } from '@src/main/agent-api/feedback-service'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import { connectionIdSchema } from '@src/shared/brands'
import {
  refOf,
  type FeedbackFields,
  type FeedbackPost,
  type FeedbackRef,
  type FeedbackReview
} from '@src/shared/feedback'
import { author, feedbackProfile, fields, issue, valueOf } from './feedback.testutil'

export const attemptedAt = Date.parse('2026-12-29T05:10:15Z')
export const checkedAt = attemptedAt + 601_000

export function matches(...issues: (typeof issue)[]) {
  const candidates = issues.map((item) => ({ ...item, createdAt: attemptedAt, own: true, exact: true }))
  return { candidates, fingerprint: 'a'.repeat(64), checkedAt }
}

export const reviewOf = (candidate = issue, assigned = false): FeedbackReview => ({
  candidates: [{ ...candidate, createdAt: attemptedAt, own: true, exact: true, assigned }],
  token: expect.any(String),
  canRelease: true,
  timeUnknown: false
})

export function choose(draft: FeedbackRef, review: FeedbackReview, number?: number) {
  const { token } = review
  const decision = number === undefined ? { kind: 'none' as const, token } : { kind: 'mine' as const, number, token }
  return { ...refOf(draft), decision }
}

export const first = v.parse(connectionIdSchema, 'first')
export const second = v.parse(connectionIdSchema, 'second')

export function setup() {
  const { open, path } = feedbackProfile()
  const store = open()
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi
      .fn<(post: FeedbackPost, signal?: AbortSignal) => ReturnType<FeedbackGitHub['create']>>()
      .mockResolvedValue({ value: issue }),
    find: vi.fn<FeedbackGitHub['find']>().mockResolvedValue(matches())
  }
  const text = vi.fn(({ title, description }: FeedbackFields) =>
    title && description ? { title, body: description } : undefined
  )
  const transport: FeedbackGitHub = {
    ...github,
    async create(post, record, signal) {
      if (!record(attemptedAt)) return { reason: 'unavailable' }
      return github.create(post, signal)
    }
  }
  const start = (profile = open()) => createFeedbackService({ store: profile, github: transport, text })
  const service = start(store)
  const draft = valueOf(service.drafts.save({ fields }))
  const ref = refOf(draft)
  const read = () => valueOf(service.drafts.read(ref.id))
  const consent = async (window = first, target = ref) => {
    const { token } = valueOf(await service.preview(window, target))
    return { ...target, token }
  }
  return { service, start, store, path, github, transport, text, draft, ref, read, consent }
}
