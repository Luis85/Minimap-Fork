/** Vom echten Tor bis zum Profil und dem Ersatz für GitHub (release/08). */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate, createContributedOperations, createFeedbackService } from '@src/main/agent-api'
import { feedbackHandlers } from '@src/main/agent-api/feedback/handlers'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import type { Owner } from '@src/shared/agent-api/caller'
import { feedbackPreview, feedbackPublish, feedbackReconcile } from '@src/shared/agent-api/operations/give-feedback'
import { connectionIdSchema } from '@src/shared/brands'
import { refOf } from '@src/shared/feedback'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'
import { author, feedbackProfile, fields, issue, post, valueOf } from '../feedback.testutil'

const operations = [feedbackPreview, feedbackPublish, feedbackReconcile] as const
const start: Owner = { kind: 'owner', window: v.parse(connectionIdSchema, 'start') }
const folder: Owner = { ...owner, window: v.parse(connectionIdSchema, 'folder') }

function setup() {
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi.fn<FeedbackGitHub['create']>().mockResolvedValue({ value: issue }),
    find: vi.fn<FeedbackGitHub['find']>().mockResolvedValue({ value: issue })
  }
  const feedback = createFeedbackService({
    github,
    store: feedbackProfile().open(),
    text: ({ title, description }) => ({ title, body: description })
  })
  const ref = refOf(valueOf(feedback.drafts.save({ fields })))
  const gate = createAgentApiGate({
    operations,
    handlers: feedbackHandlers({ feedback }),
    access: { check: vi.fn() },
    isOpen: () => true,
    contributed: {
      ...createContributedOperations([]),
      callsOf: () => operations.map(({ id }) => id)
    }
  })
  const ask = (caller: Owner, operation: string, input: unknown) => gate.forWindow.answer({ caller, operation, input })
  const consent = async (window: Owner) => {
    const preview = v.parse(feedbackPreview.output, valueOf(await ask(window, 'feedback.preview', ref)))
    expect(preview.post).toEqual(post)
    expect(github.create).not.toHaveBeenCalled()
    return { ...ref, token: preview.token }
  }
  return { github, feedback, gate, ask, consent, ref }
}

it.each([start, folder])('bindet die Vorschau an das Fenster $window und verbraucht sie beim Klick', async (window) => {
  const { ask, github, consent } = setup()
  const input = await consent(window)
  const other = window.window === start.window ? folder : start
  expect(await ask(other, 'feedback.publish', input)).toEqual({ reason: 'expired' })
  expect(await ask(window, 'feedback.publish', { ...input, title: 'Anders' })).toMatchObject({
    reason: 'invalid-input'
  })
  expect(github.create).not.toHaveBeenCalled()
  expect(await ask(window, 'feedback.publish', input)).toMatchObject({
    ok: true,
    value: { draft: { status: { kind: 'published', issue } } }
  })
  expect(await ask(window, 'feedback.publish', input)).toEqual({ reason: 'expired' })
  expect(github.create).toHaveBeenCalledExactlyOnceWith(post, expect.any(AbortSignal))
})

it('prüft einen offenen Versand ohne neuen POST auch nach dem Wechsel auf die Startseite', async () => {
  const { ask, github, consent, feedback, ref } = setup()
  github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await ask(folder, 'feedback.publish', await consent(folder))).toEqual({ reason: 'unclear' })
  const updated = refOf(valueOf(feedback.drafts.read(ref.id)))
  expect(github.find).not.toHaveBeenCalled()
  expect(await ask(start, 'feedback.reconcile', updated)).toMatchObject({
    ok: true,
    value: { draft: { status: { kind: 'published', issue } } }
  })
  expect(github.find).toHaveBeenCalledExactlyOnceWith(post, expect.any(AbortSignal))
  expect(github.create).toHaveBeenCalledOnce()
})

it('verweigert auch bei gültiger Zustimmung alle drei Aufrufe ohne Fenster', async () => {
  const { ask, github, consent, gate, ref } = setup()
  const submit = await consent(start)
  for (const { id } of operations) {
    const input = id === 'feedback.publish' ? submit : ref
    for (const caller of [ownAgent, codex])
      expect(await gate.answer({ caller, operation: id, input })).toEqual({ reason: 'human-only' })
    for (const environment of [U, null])
      expect(await gate.forExtension('workflow').call(id, input, { environment })).toEqual({ reason: 'human-only' })
    expect(await ask(owner, id, input)).toEqual({ reason: 'no-window' })
  }
  expect(github.account).toHaveBeenCalledOnce()
  expect(github.create).not.toHaveBeenCalled()
  expect(github.find).not.toHaveBeenCalled()
})
