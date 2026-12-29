/** Der Neuabgleich verbindet den Profilspeicher mit dem ausdrücklich eingesetzten GitHub-CLI-Ersatz. */
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import * as v from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import { createFeedbackGitHub } from '@src/main/adapters/github-cli/feedback'
import { createFeedbackService } from '@src/main/agent-api/feedback-service'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { attemptedAt, choose, first } from './feedback-service.testutil'
import { feedbackProfile, fields, issue, valueOf } from './feedback.testutil'

const standIn = join(import.meta.dirname, '../../../fakes/feedback-e2e.mjs')
const savedAt = Date.parse('2026-12-29T05:10:14Z')
const text = { title: fields.title, body: fields.description }
const author = { id: 8, login: 'Ada' }
const post = { ...text, author }
const created = {
  ...text,
  number: issue.number,
  html_url: issue.url,
  user: author,
  created_at: '2026-12-29T05:10:16Z'
}
const traceCall = v.pipe(v.string(), v.parseJson(), v.object({ args: v.array(v.string()), input: v.unknown() }))

afterEach(() => vi.useRealTimers())

async function lostFeedback() {
  vi.useFakeTimers({ toFake: ['Date'], now: savedAt })
  const { open, path } = feedbackProfile()
  const folder = dirname(path)
  const issuePath = join(folder, 'issues.jsonl')
  writeFileSync(join(folder, 'mode'), 'lost')
  const start = () =>
    createFeedbackService({
      store: open(),
      github: createFeedbackGitHub(() => ({ file: process.execPath, before: [standIn, folder] })),
      text: ({ title, description }) => ({ title, body: description })
    })

  const service = start()
  const draft = valueOf(service.drafts.save({ fields }))
  const ref = refOf(draft)
  const preview = valueOf(await service.preview(first, ref))
  expect(preview.post).toEqual(post)
  expect(await service.publish(first, { ...ref, token: preview.token })).toEqual({ reason: 'unclear' })
  expect(JSON.parse(readFileSync(issuePath, 'utf8'))).toEqual(created)

  const attempt: FeedbackDraft = {
    id: draft.id,
    revision: 2,
    fields,
    updatedAt: savedAt,
    status: { kind: 'unclear', post, attemptedAt }
  }
  function expectProfile(row: FeedbackDraft) {
    expect(open().read()).toEqual({ value: { drafts: [row] } })
  }
  function expectSinglePost() {
    const calls = readFileSync(join(folder, 'calls.jsonl'), 'utf8')
      .trimEnd()
      .split('\n')
      .map((line) => v.parse(traceCall, line))
    expect(calls.filter(({ args }) => args[4] === 'POST')).toEqual([
      {
        args: ['api', '--hostname', 'github.com', '-X', 'POST', 'repos/MichaelKayos/Minimap/issues', '--input', '-'],
        input: text
      }
    ])
  }
  expectProfile(attempt)
  return { attempt, issuePath, start, expectProfile, expectSinglePost }
}

it('lässt nach Neustart ein umbenanntes eigenes Issue als einzigen Kandidaten offen', async () => {
  const { attempt, issuePath, start, expectProfile, expectSinglePost } = await lostFeedback()
  writeFileSync(issuePath, JSON.stringify({ ...created, title: 'Vom Betreuer umbenannt' }) + '\n')
  const service = start()
  const ref = refOf(attempt)
  const { draft, review } = valueOf(await service.reconcile(first, ref))
  expect(draft).toEqual(attempt)
  expect(review).toEqual({
    candidates: [{ ...issue, own: true, exact: false, assigned: false }],
    token: expect.any(String),
    canRelease: false,
    timeUnknown: false
  })
  expect(await service.reconcile(first, { ...ref, decision: { kind: 'none', token: review!.token } })).toEqual({
    reason: 'feedback-wait'
  })
  expectProfile(attempt)
  expectSinglePost()
})

it('belässt den Versuch nach Neustart bei Leersuche und spätem Treffer bis zur Zuordnung offen', async () => {
  const { attempt, issuePath, start, expectProfile, expectSinglePost } = await lostFeedback()
  const hidden = issuePath + '.hidden'
  renameSync(issuePath, hidden)
  vi.setSystemTime(attemptedAt + 601_000)
  const service = start()
  const ref = refOf(attempt)
  const empty = valueOf(await service.reconcile(first, ref))
  expect(empty.review).toEqual({ candidates: [], canRelease: false, timeUnknown: false, token: expect.any(String) })
  expect(await service.reconcile(first, choose(ref, empty.review!))).toEqual({ reason: 'feedback-wait' })
  expectProfile(attempt)

  renameSync(hidden, issuePath)
  const published: FeedbackDraft = { ...attempt, revision: 3, status: { kind: 'published', post, issue } }
  const shown = valueOf(await service.reconcile(first, ref))
  expect(shown.draft).toEqual(attempt)
  expect(shown.review?.candidates).toEqual([{ ...issue, own: true, exact: true, assigned: false }])
  expectProfile(attempt)
  const result = await service.reconcile(first, choose(ref, shown.review!, issue.number))
  expect(result).toEqual({ value: { draft: published } })
  expectProfile(published)
  expectSinglePost()
})
