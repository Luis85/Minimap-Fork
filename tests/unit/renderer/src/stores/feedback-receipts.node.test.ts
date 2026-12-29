/** Ein bestätigter Link, den das Profil noch nicht hat, darf beim Beenden nicht still verloren gehen. */
import { expect, it, vi } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, unclear } from './feedback.testutil'

const unsaved = { issue, postedBy: preview.post.author }
const result = { ok: true, value: { draft: unclear, unsaved } } as const

async function withLink() {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.publish, () => result)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.receipt).toEqual(unsaved)
  return { api, store }
}

it('schützt den Beleg nach Schreibfehler und gibt das Fenster erst nach dem Sichern frei', async () => {
  const { api, store } = await withLink()
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-storage' }))
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
  await store.submit('check')
  expect(store.unsaved()).toBe(true)
  expect(store.dirty).toBe(false)
  expect(await store.leave(vi.fn())).toBe(false)
  expect(store.staying).toBe(true)
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(await store.close()).toBe(false)
  expect(api.feedback.close).not.toHaveBeenCalled()
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.submit('check')
  expect(store.unsaved()).toBe(false)
  expect(store.receipt).toBeUndefined()
  expect(store.issue).toEqual(issue)
  expect(await store.leave(vi.fn())).toBe(true)
  expect(await store.close()).toBe(true)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it('widerruft die Zustimmung, wenn der ungesicherte Beleg erst danach ankommt', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<typeof result>()
  api.answer(contract.feedback.publish, () => pending.promise)
  await store.previewDraft()
  const sending = store.submit('publish', preview.token)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  pending.resolve(result)
  await sending
  expect(withdraw).toHaveBeenCalledOnce()
  expect(api.feedback.changed).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
  expect(store.staying).toBe(true)
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(store.unsaved()).toBe(true)
})

it('hält den Link nach einem Entwurfswechsel für die Rückfrage bereit und erlaubt bewusstes Schließen', async () => {
  const { api, store } = await withLink()
  expect(await store.select()).toBe(true)
  expect(store.issue).toBeUndefined()
  expect(await store.leave(vi.fn())).toBe(false)
  expect(await store.close()).toBe(false)
  expect(store.pendingIssues).toEqual([issue])
  expect(await store.close(true)).toBe(true)
  expect(store.pendingIssues).toEqual([])
  expect(store.unsaved()).toBe(false)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
})

it.each(['entfernt', 'gesichert'])(
  'gibt auch die Liste frei, sobald ein anderes Fenster den Beleg %s hat',
  async (action) => {
    const { api, store } = await withLink()
    await store.select()
    expect(store.unsaved()).toBe(true)
    api.answer(contract.feedback.list, () => ({ value: action === 'entfernt' ? [] : [summaryOf(published)] }))
    await store.reload()
    expect(store.pendingIssues).toEqual([])
    expect(store.unsaved()).toBe(false)
    expect(await store.close()).toBe(true)
  }
)
