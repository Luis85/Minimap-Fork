/** Eine ausbleibende Antwort darf nach Neustart und Zeitumstellung keinen Doppelversand ermöglichen. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { refOf } from '@src/shared/feedback'
import { choose, first, matches, setup } from './feedback-service.testutil'
import { issue, post, valueOf } from './feedback.testutil'

const attemptedAt = Date.parse('2026-12-29T05:10:15Z')
const tenMinutes = 600_000

async function interrupted() {
  const box = setup()
  const input = await box.consent()
  box.github.create.mockResolvedValueOnce({ reason: 'unclear' })
  expect(await box.service.publish(first, input)).toEqual({ reason: 'unclear' })
  const next = box.start()
  const attempt = box.read()
  return { ...box, attempt, next }
}

it('hält die Zeit von GitHub schon vor dem POST im Profil und bewahrt sie beim Neustart', async () => {
  const { service, start, github, consent } = setup()
  const input = await consent()
  const persisted = vi.fn()
  github.create.mockImplementationOnce(async () => {
    persisted(valueOf(start().drafts.read(input.id)).status)
    return { reason: 'unclear' }
  })
  expect(await service.publish(first, input)).toEqual({ reason: 'unclear' })
  const expected = { kind: 'unclear', post, attemptedAt }
  expect(persisted).toHaveBeenCalledExactlyOnceWith(expected)
  expect(valueOf(start().drafts.read(input.id)).status).toEqual(expected)
})

it.each([-60_000, 0, tenMinutes - 1000, tenMinutes])(
  'hält einen frühen Negativbefund nach %i ms auch bei vorgestellter Rechneruhr offen',
  async (elapsed) => {
    const { github, attempt, next, read } = await interrupted()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(attemptedAt + 86_400_000)
    try {
      github.find.mockResolvedValueOnce({ ...matches(), checkedAt: attemptedAt + elapsed })
      const reason = elapsed < 0 ? 'feedback-check-clock' : 'feedback-wait'
      const empty = valueOf(await next.reconcile(first, attempt))
      expect(empty.review).toMatchObject({ candidates: [], canRelease: false, timeUnknown: elapsed < 0 })
      expect(await next.reconcile(first, choose(attempt, empty.review!))).toEqual({ reason })
      expect(read()).toEqual(attempt)
      expect(await next.preview(first, read())).toEqual({ reason: 'feedback-locked' })
      github.find.mockResolvedValue({ ...matches(issue), checkedAt: attemptedAt + 1000 })
      const { review, draft } = valueOf(await next.reconcile(first, attempt))
      expect(draft).toEqual(attempt)
      expect(review?.candidates).toEqual([
        { ...issue, exact: true, createdAt: attemptedAt, own: true, assigned: false }
      ])
      const found = valueOf(await next.reconcile(first, choose(attempt, review!, issue.number)))
      expect(found.draft.status).toEqual({ kind: 'published', post, issue })
      expect(github.create).toHaveBeenCalledOnce()
    } finally {
      clock.mockRestore()
    }
  }
)

it('ordnet bei rückläufiger GitHub-Zeit auch einen exakten Treffer erst nach Bestätigung zu', async () => {
  const { github, attempt, next, read } = await interrupted()
  github.find.mockResolvedValue({ ...matches(issue), checkedAt: attemptedAt - 1000 })
  const { review } = valueOf(await next.reconcile(first, attempt))
  expect(review).toEqual({
    candidates: [{ ...issue, createdAt: attemptedAt, own: true, exact: true, assigned: false }],
    token: expect.any(String),
    canRelease: false,
    timeUnknown: true
  })
  expect(read()).toEqual(attempt)
  const decision = { kind: 'mine', number: issue.number, token: review!.token } as const
  const confirmed = valueOf(await next.reconcile(first, { ...refOf(attempt), decision }))
  expect(confirmed.draft.status).toEqual({ kind: 'published', post, issue })
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.create).toHaveBeenCalledOnce()
})

it('gibt eine neue Vorschau erst nach der Wartezeit und erneuter Suche frei', async () => {
  const { github, attempt, next } = await interrupted()
  github.find.mockResolvedValue({ ...matches(), checkedAt: attemptedAt + tenMinutes + 1000 })
  const shown = valueOf(await next.reconcile(first, attempt))
  expect(shown.draft).toEqual(attempt)
  expect(shown.review).toMatchObject({ candidates: [], canRelease: true })
  expect(await next.preview(first, attempt)).toEqual({ reason: 'feedback-locked' })
  const ready = valueOf(await next.reconcile(first, choose(attempt, shown.review!))).draft
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(ready.status).toEqual({ kind: 'draft' })
  expect(ready.fields).toEqual(attempt.fields)
  const { token } = valueOf(await next.preview(first, ready))
  expect(github.create).toHaveBeenCalledOnce()
  await next.publish(first, { ...refOf(ready), token })
  expect(github.create).toHaveBeenCalledTimes(2)
})

it('zeigt den Link zum geänderten Issue, ohne Entwurf oder Zustimmung wieder freizugeben', async () => {
  const { github, next, attempt, read } = await interrupted()
  const candidates = [{ ...issue, createdAt: attemptedAt, own: true, exact: false, assigned: false }]
  github.find.mockResolvedValueOnce({
    candidates: [{ ...issue, createdAt: attemptedAt, own: true, exact: false }],
    fingerprint: 'a'.repeat(64),
    checkedAt: attemptedAt
  })
  expect(await next.reconcile(first, attempt)).toEqual({
    value: { draft: attempt, review: { token: expect.any(String), candidates, canRelease: false, timeUnknown: false } }
  })
  expect(read()).toEqual(attempt)
  expect(await next.preview(first, attempt)).toEqual({ reason: 'feedback-locked' })
  expect(github.create).toHaveBeenCalledOnce()
})

it('legt einen offenen Versuch ohne Zeit erst nach ausdrücklicher Bestätigung beiseite', () => {
  const { path, start, draft, github } = setup()
  const invalid = JSON.stringify({ version: 1, drafts: [{ ...draft, status: { kind: 'unclear', post } }] })
  writeFileSync(path, invalid)
  const next = start()
  expect(next.drafts.list()).toEqual({ reason: 'feedback-corrupt' })
  expect(next.drafts.save({ fields: draft.fields })).toEqual({ reason: 'feedback-corrupt' })
  const offer = valueOf(next.prepareRestart(first))
  if (offer.kind !== 'backup') throw new Error(offer.kind)
  expect(offer.reason).toBe('feedback-corrupt')
  expect(readFileSync(path, 'utf8')).toBe(invalid)
  expect(next.restart(first, offer.token)).toEqual({ value: true })
  expect(start().drafts.list()).toEqual({ value: [] })
  const copy = readdirSync(dirname(path)).find((name) => name.startsWith(basename(path) + '.corrupt-'))
  expect(copy).toBe(basename(offer.path))
  expect(readFileSync(join(dirname(path), copy!), 'utf8')).toBe(invalid)
  expect(github.find).not.toHaveBeenCalled()
  expect(github.create).not.toHaveBeenCalled()
})
