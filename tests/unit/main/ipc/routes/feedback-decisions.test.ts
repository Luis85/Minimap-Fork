/** Zustimmung zum Versand und ausdrückliche Auswahl nach einem unklaren Versuch (release/08). */
import { expect, it, vi } from 'vitest'
import { feedback as api } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { attemptedAt, choose, matches, reviewOf } from '../../agent-api/feedback-service.testutil'
import { author, issue, post, valueOf } from '../../agent-api/feedback.testutil'
import { expired, setup } from './feedback.testutil'

it.each(['Schließen', 'Neuladen'])(
  'verwirft nach %s auch bei der gleichen Fensterkennung die frühere Zustimmung',
  async (how) => {
    const { page, leave, call, github, begin, endScopeOf } = setup()
    const { registration, ref } = await begin()
    const { token } = valueOf(await call(api.preview, ref, page))
    if (how === 'Neuladen') endScopeOf(page, 'reload')
    else expect(await call(api.close, { registration }, page)).toBe(true)
    expect(leave.hasProtectedPage()).toBe(false)
    expect(await call(api.preview, ref, page)).toEqual(expired)
    valueOf(await call(api.open, undefined, page))
    expect(await call(api.publish, { ...ref, token }, page)).toEqual(expired)
    expect(github.create).not.toHaveBeenCalled()
    expect(github.account).toHaveBeenCalledOnce()
  }
)

it('bricht die Kontoabfrage beim Schließen ab und behält die neuere Vorschau', async () => {
  const { page, call, github, begin } = setup()
  const { registration, ref } = await begin()
  const waiting = deferred<{ value: typeof author }>()
  const started = deferred<AbortSignal | undefined>()
  github.account.mockImplementationOnce((signal) => {
    started.resolve(signal)
    return waiting.promise
  })
  const pending = call(api.preview, ref, page)
  const signal = await started.promise
  expect(await call(api.close, { registration }, page)).toBe(true)
  expect(signal?.aborted).toBe(true)
  valueOf(await call(api.open, undefined, page))
  const preview = valueOf(await call(api.preview, ref, page))
  waiting.resolve({ value: author })
  expect(await pending).toHaveProperty('reason')
  expect(preview.post).toEqual(post)
  expect(github.create).not.toHaveBeenCalled()
  expect(await call(api.publish, { ...ref, token: preview.token }, page)).toMatchObject({
    value: { draft: { status: { kind: 'published', issue } } }
  })
  expect(github.create).toHaveBeenCalledExactlyOnceWith(post, expect.any(Function), expect.any(AbortSignal))
})

it('verlangt die eigene Vorschau und verwirft zusätzlichen Text vor dem Tor', async () => {
  const { page, call, github, answer, begin, store } = setup()
  const { ref } = await begin()
  const before = store.read()
  expect(await call(api.publish, { ...ref, token: ref.id }, page)).toEqual(expired)
  const { token } = valueOf(await call(api.preview, ref, page))
  const other = fakePage(2)
  valueOf(await call(api.open, undefined, other))
  const consent = { ...ref, token }
  expect(await call(api.publish, consent, other)).toEqual(expired)
  answer.mockClear()
  const changed = { ...consent, title: 'Anders' }
  await expect(call(api.publish, changed, page)).rejects.toThrow()
  expect(answer).not.toHaveBeenCalled()
  expect(github.create).not.toHaveBeenCalled()
  expect(store.read()).toEqual(before)
  expect(await call(api.publish, consent, page)).toMatchObject({
    ok: true,
    value: { draft: { status: { kind: 'published', post, issue } } }
  })
  expect(await call(api.publish, consent, page)).toEqual(expired)
  expect(github.create).toHaveBeenCalledOnce()
})

it('erlaubt nach Dialogwechsel keinen Versand, solange die Kontoabfrage beim Adapter noch läuft', async () => {
  const { page, call, github, begin, store } = setup()
  const { ref } = await begin()
  const before = store.read()
  const { token } = valueOf(await call(api.preview, ref, page))
  const wait = deferred<void>()
  const recorded = vi.fn()
  github.create.mockImplementationOnce(async (_post, record) => {
    await wait.promise
    recorded(record(attemptedAt))
    return { reason: 'unavailable' }
  })
  const pending = call(api.publish, { ...ref, token }, page)
  expect(github.create).toHaveBeenCalledOnce()
  valueOf(await call(api.open, undefined, page))
  wait.resolve()
  expect(await pending).toEqual(expired)
  expect(recorded).toHaveBeenCalledExactlyOnceWith(false)
  expect(store.read()).toEqual(before)
})

async function lostReply() {
  const box = setup()
  const { page, call, github, begin, store } = box
  const { ref, registration } = await begin()
  const { token } = valueOf(await call(api.preview, ref, page))
  const wait = deferred<{ reason: 'unclear' }>()
  github.create.mockImplementationOnce(async (_post, record) =>
    record(attemptedAt) ? wait.promise : { reason: 'unavailable' }
  )
  const pending = call(api.publish, { ...ref, token }, page)
  const status = { kind: 'unclear', post, attemptedAt }
  expect(store.read()).toMatchObject({ value: { drafts: [{ id: ref.id, revision: ref.revision + 1, status }] } })
  wait.resolve({ reason: 'unclear' })
  expect(await pending).toEqual({ reason: 'unclear' })
  const attempt = valueOf(await call(api.read, { registration, id: ref.id }, page))
  expect(attempt.status).toEqual(status)
  expect(github.find).not.toHaveBeenCalled()
  return { ...box, attempt, ref, token }
}

it('sucht nach verlorener Antwort erst auf Wunsch und ordnet nur nach Bestätigung und erneuter Suche zu', async () => {
  const { page, call, github, attempt, ref, endScopeOf, store } = await lostReply()
  endScopeOf(page, 'reload')
  const { drafts } = valueOf(await call(api.open, undefined, page))
  expect(drafts).toMatchObject([{ ...refOf(attempt), state: 'unclear' }])
  expect(await call(api.reconcile, ref, page)).toEqual({ reason: 'feedback-changed' })
  expect(github.find).not.toHaveBeenCalled()
  const found = valueOf(await call(api.reconcile, refOf(attempt), page))
  expect(found).toEqual({ draft: attempt, review: reviewOf() })
  expect(github.find).toHaveBeenCalledExactlyOnceWith(post, attemptedAt, expect.any(AbortSignal))
  const choice = choose(attempt, found.review!, issue.number)
  const other = fakePage(2)
  valueOf(await call(api.open, undefined, other))
  expect(await call(api.reconcile, choice, other)).toEqual(expired)
  expect(await call(api.reconcile, { ...choice, ...ref }, page)).toEqual(expired)
  expect(github.find).toHaveBeenCalledOnce()
  expect(store.read()).toEqual({ value: { drafts: [attempt] } })
  const result = await call(api.reconcile, choice, page)
  const published = { ...attempt, revision: attempt.revision + 1, status: { kind: 'published', post, issue } }
  expect(result).toEqual({ ok: true, value: { draft: published } })
  expect(store.read()).toEqual({ value: { drafts: [published] } })
  expect(await call(api.reconcile, choice, page)).toEqual(expired)
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(github.find).toHaveBeenLastCalledWith(post, attemptedAt, expect.any(AbortSignal))
  expect(github.create).toHaveBeenCalledOnce()
})

it('bricht die ausstehende Bestätigung bei neuem Dialog ab und entwertet die Wahl', async () => {
  const { page, call, github, attempt, store } = await lostReply()
  const { review } = valueOf(await call(api.reconcile, refOf(attempt), page))
  const choice = choose(attempt, review!, issue.number)
  const wait = deferred<ReturnType<typeof matches>>()
  github.find.mockReturnValueOnce(wait.promise)
  const pending = call(api.reconcile, choice, page)
  expect(github.find).toHaveBeenCalledTimes(2)
  valueOf(await call(api.open, undefined, page))
  wait.resolve(matches(issue))
  expect(await pending).toEqual({ reason: 'unclear' })
  expect(await call(api.reconcile, choice, page)).toEqual(expired)
  expect(store.read()).toEqual({ value: { drafts: [attempt] } })
  expect(github.create).toHaveBeenCalledOnce()
})

it('gibt auch bei leerer Suche nur auf ausdrückliche Wahl frei und fordert eine neue Vorschau', async () => {
  const { page, call, github, attempt, token, store } = await lostReply()
  github.find.mockResolvedValue(matches())
  const { review } = valueOf(await call(api.reconcile, refOf(attempt), page))
  expect(review).toMatchObject({ canRelease: true, candidates: [] })
  expect(store.read()).toEqual({ value: { drafts: [attempt] } })
  const { draft } = valueOf(await call(api.reconcile, choose(attempt, review!), page))
  expect(draft.status).toEqual({ kind: 'draft' })
  expect(github.find).toHaveBeenCalledTimes(2)
  expect(await call(api.publish, { ...refOf(draft), token }, page)).toEqual(expired)
  expect(github.create).toHaveBeenCalledOnce()
})

it('zeigt den ungesicherten Link auch im zweiten Fenster und löscht nur mit seiner Nummer', async () => {
  const { page, call, github, begin, store } = setup()
  const { ref } = await begin()
  const { token } = valueOf(await call(api.preview, ref, page))
  github.create.mockImplementationOnce(async (_post, record) => {
    if (!record(attemptedAt)) return { reason: 'unavailable' }
    vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    return { value: issue }
  })
  const { draft, unsaved } = valueOf(await call(api.publish, { ...ref, token }, page))
  expect(unsaved).toEqual({ issue })
  const other = fakePage(2)
  const { registration } = valueOf(await call(api.open, undefined, other))
  const read = { registration, id: ref.id }
  expect(await call(api.read, read, other)).toEqual({ value: draft, unsaved })
  const remove = { registration, ref: refOf(draft) }
  expect(await call(api.remove, remove, other)).toEqual({ reason: 'feedback-changed' })
  expect(await call(api.remove, { ...remove, confirmedIssue: issue.number + 1 }, other)).toEqual({
    reason: 'feedback-changed'
  })
  expect(await call(api.read, read, other)).toEqual({ value: draft, unsaved })
  expect(await call(api.remove, { ...remove, confirmedIssue: issue.number }, other)).toEqual({ value: true })
  expect(await call(api.read, read, other)).toEqual({ reason: 'feedback-missing' })
  expect(github.create).toHaveBeenCalledOnce()
})
