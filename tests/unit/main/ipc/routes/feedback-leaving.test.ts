/** Eine bestätigte Beendigung sperrt neue Veröffentlichungen, auch bevor die alte Fensterseite endet (release/08). */
import { expect, it } from 'vitest'
import { feedback as api } from '@src/shared/contract/feedback'
import { deferred } from '@tests/support/deferred'
import { attemptedAt } from '../../agent-api/feedback-service.testutil'
import { fields, issue, valueOf } from '../../agent-api/feedback.testutil'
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

it.each(['leavingPage', 'quitting'] as const)(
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
    else box.leavingPage()
    wait.resolve()
    expect(await recorded.promise).toBe(false)
    expect(await pending).toEqual(expired)
    expect(store.read()).toEqual(before)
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
