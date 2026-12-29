/** Der echte Feedbackdienst mit wiederöffnbarem Profil, zwei Fenstern und nachgebildetem GitHub. */
import * as v from 'valibot'
import { vi } from 'vitest'
import { createFeedbackService } from '@src/main/agent-api/feedback-service'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import { connectionIdSchema } from '@src/shared/brands'
import { refOf, type FeedbackFields } from '@src/shared/feedback'
import { author, feedbackProfile, fields, issue, valueOf } from './feedback.testutil'

export const first = v.parse(connectionIdSchema, 'first')
export const second = v.parse(connectionIdSchema, 'second')

export function setup() {
  const { open, path } = feedbackProfile()
  const store = open()
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi.fn<FeedbackGitHub['create']>().mockResolvedValue({ value: issue }),
    find: vi.fn<FeedbackGitHub['find']>().mockResolvedValue({ value: null })
  }
  const text = vi.fn(({ title, description }: FeedbackFields) =>
    title && description ? { title, body: description } : undefined
  )
  const start = (profile = open()) => createFeedbackService({ store: profile, github, text })
  const service = start(store)
  const draft = valueOf(service.drafts.save({ fields }))
  const ref = refOf(draft)
  const read = () => valueOf(service.drafts.read(ref.id))
  const consent = async (window = first, target = ref) => {
    const { token } = valueOf(await service.preview(window, target))
    return { ...target, token }
  }
  return { service, start, store, path, github, text, draft, ref, read, consent }
}
