/** Verhalten der Feedback-Routen beim Neuladen und Beenden (release/08). */
import { expect, it } from 'vitest'
import { feedback as api } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { attemptedAt } from '../../agent-api/feedback-service.testutil'
import { fields, issue, post, valueOf } from '../../agent-api/feedback.testutil'
import { expired, setup } from './feedback.testutil'

async function preview() {
  const box = setup()
  const { registration, ref } = await box.begin()
  const { token } = valueOf(await box.call(api.preview, ref, box.page))
  return { ...box, registration, ref, consent: { ...ref, token } }
}

it.each(['leavingPage', 'quitting'] as const)(
  'sperrt bei %s den alten Versand, lässt die letzte Eingabe aber zu',
  async (phase) => {
    const box = await preview()
    const { page, registration, call, github, consent, ref, store } = box
    const before = store.read()
    if (phase === 'quitting') box.quitting.mockReturnValue(true)
    else box.leavingPage()
    expect(await call(api.publish, consent, page)).toEqual(expired)
    expect(await call(api.preview, ref, page)).toEqual(expired)
    expect(await call(api.reconcile, ref, page)).toEqual(expired)
    expect(github.create).not.toHaveBeenCalled()
    expect(github.account).toHaveBeenCalledOnce()
    expect(store.read()).toEqual(before)
    const edit = { ref, fields: { ...fields, title: 'Letzte Eingabe' } }
    const saved = valueOf(await call(api.save, { registration, sequence: 2, edit }, page))
    expect(saved.fields).toEqual(edit.fields)
    expect(await call(api.close, { registration }, page)).toBe(true)
  }
)

it.each(['leavingPage', 'quitting', 'Dialogschluss'] as const)(
  'stoppt bei %s einen Versand während der Kontoabfrage vor dem POST',
  async (phase) => {
    const box = await preview()
    const { page, call, github, consent, store } = box
    const before = store.read()
    const wait = deferred<void>()
    const recorded = deferred<boolean>()
    github.create.mockImplementationOnce(async (_post, record) => {
      await wait.promise
      recorded.resolve(record(attemptedAt))
      return { reason: 'unavailable' }
    })
    const pending = call(api.publish, consent, page)
    expect(github.create).toHaveBeenCalledOnce()
    if (phase === 'quitting') box.quitting.mockReturnValue(true)
    else if (phase === 'Dialogschluss')
      expect(await call(api.close, { registration: box.registration }, page)).toBe(true)
    else box.leavingPage()
    wait.resolve()
    expect(await recorded.promise).toBe(false)
    expect(await pending).toEqual(expired)
    expect(store.read()).toEqual(before)
  }
)

it('gibt den Entwurf beim Dialogschluss schon während der Kontoabfrage wieder frei', async () => {
  const { page, registration, call, github, consent, ref, store } = await preview()
  const before = store.read()
  const account = deferred<void>()
  github.create.mockImplementationOnce(async (_post, record, signal) => {
    signal?.addEventListener('abort', () => account.resolve(), { once: true })
    await account.promise
    return record(attemptedAt) ? { value: issue } : { reason: 'unavailable' }
  })
  const pending = call(api.publish, consent, page)
  expect(github.create).toHaveBeenCalledOnce()
  expect(await call(api.close, { registration }, page)).toBe(true)
  try {
    expect(github.create.mock.calls[0]?.[2]?.aborted).toBe(true)
  } finally {
    account.resolve()
  }
  expect(await pending).toEqual(expired)
  valueOf(await call(api.open, undefined, page))
  const fresh = valueOf(await call(api.preview, ref, page))
  expect(fresh.token).not.toBe(consent.token)
  expect(await call(api.publish, consent, page)).toEqual(expired)
  expect(store.read()).toEqual(before)
  expect(github.create).toHaveBeenCalledOnce()
})

it('entzieht vor der Abbruchmeldung an die Kontoabfrage die Zustimmung', async () => {
  const { page, registration, call, github, consent, store } = await preview()
  const before = store.read()
  const recorded = deferred<boolean>()
  github.create.mockImplementationOnce(async (_post, record, signal) => {
    signal?.addEventListener('abort', () => recorded.resolve(record(attemptedAt)), { once: true })
    await recorded.promise
    return { reason: 'unclear' }
  })
  const pending = call(api.publish, consent, page)
  expect(github.create).toHaveBeenCalledOnce()
  expect(await call(api.close, { registration }, page)).toBe(true)
  expect(await recorded.promise).toBe(false)
  expect(await pending).toEqual(expired)
  expect(store.read()).toEqual(before)
})

it.each(['bestätigt', 'abgelehnt', 'ohne Antwort'] as const)(
  'nach Dialogschluss zählt die Antwort auf den laufenden Versand (%s)',
  async (answer) => {
    const { page, call, github, registration, consent, ref, profile } = await preview()
    const wait = deferred<void>()
    github.create.mockImplementationOnce(async (_post, record, signal) => {
      if (!record(attemptedAt)) return { reason: 'unavailable' }
      await wait.promise
      if (signal?.aborted || answer === 'ohne Antwort') return { reason: 'unclear' }
      return answer === 'bestätigt' ? { value: issue } : { reason: 'forbidden' }
    })
    const pending = call(api.publish, consent, page)
    expect(github.create).toHaveBeenCalledOnce()
    expect(await call(api.close, { registration }, page)).toBe(true)
    const reopened = valueOf(await call(api.open, undefined, page))
    const attempt = { id: ref.id, revision: ref.revision + 1 }
    expect(reopened.drafts).toMatchObject([{ ...attempt, state: 'unclear' }])
    expect(await call(api.publish, consent, page)).toEqual(expired)
    expect(await call(api.reconcile, attempt, page)).toEqual({ reason: 'feedback-busy' })
    expect(await call(api.remove, { registration: reopened.registration, ref: attempt }, page)).toEqual({
      reason: 'feedback-busy'
    })
    wait.resolve()
    await pending
    const draft = valueOf(await call(api.read, { registration: reopened.registration, id: ref.id }, page))
    const expected = {
      bestätigt: { kind: 'published', post, issue },
      abgelehnt: { kind: 'draft' },
      'ohne Antwort': { kind: 'unclear', post, attemptedAt }
    }
    expect(draft.status).toEqual(expected[answer])
    expect(profile.open().read()).toMatchObject({ value: { drafts: [draft] } })
    expect(await call(api.list, { registration: reopened.registration }, page)).toMatchObject({
      value: [{ ...refOf(draft), state: expected[answer].kind }]
    })
    expect(github.create).toHaveBeenCalledOnce()
    expect(github.find).not.toHaveBeenCalled()
  }
)

it('bewahrt den bestätigten Link, wenn der POST vor dem Neuladen schon begonnen hat', async () => {
  const { page, call, github, consent, leavingPage, endScopeOf, store } = await preview()
  const wait = deferred<void>()
  github.create.mockImplementationOnce(async (_post, record) => {
    if (!record(attemptedAt)) return { reason: 'unavailable' }
    await wait.promise
    return { value: issue }
  })
  const pending = call(api.publish, consent, page)
  expect(store.read()).toMatchObject({ value: { drafts: [{ status: { kind: 'unclear', attemptedAt } }] } })
  leavingPage()
  endScopeOf(page, 'reload')
  wait.resolve()
  await pending
  expect(store.read()).toMatchObject({ value: { drafts: [{ status: { kind: 'published', issue } }] } })
  expect(github.create).toHaveBeenCalledOnce()
})
