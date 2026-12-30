/** Eine Versandmeldung kann anderen Rückfragen und sogar ihrer direkten Antwort zuvorkommen (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { onWindowNotice } from '@src/renderer/src/frame/window-notices'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, unclear } from './feedback.testutil'

const status = { registration: 1, ...refOf(unclear) }
const running = { ...summaryOf(unclear), sending: true } as const
const receipt = { issue }
const received = { value: unclear, unsaved: receipt }
const failure = { reason: 'feedback-storage' } as const

it.each([draft, unclear])('gibt Fassung $revision nach zwei Lesefehlern erst nach erneutem Lesen frei', async (old) => {
  const { api, store } = await openFeedback(old)
  const revision = old === draft ? 2 : 4
  api.answer(contract.feedback.read, () => failure)
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.remove, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-changed' }))
  api.emit('feedback.sending', { ...status, revision, sending: true })
  await flushPromises()
  api.emit('feedback.sending', { ...status, revision, sending: false })
  await flushPromises()
  expect(store.sending).toBe(false)
  expect(store.reason).toBe(failure.reason)
  expect(store.draft).toEqual(old)
  expect(store.canPreview).toBe(false)
  await store.submit('check')
  await store.remove()
  store.update({ title: 'Noch nicht in der neuen Fassung' })
  await flushPromises()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.save).not.toHaveBeenCalled()
  const current = { ...published, revision: revision + 1 }
  api.answer(contract.feedback.read, () => ({ value: current }))
  expect(await store.select(old.id)).toBe(true)
  expect(store.issue).toEqual(issue)
  expect(store.verifying).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(['ausgewählt', 'nur aufgelistet'])(
  'erklärt die zurückgenommene Freigabe bei einem nachgereichten Beleg (%s)',
  async (where) => {
    const { api, store } = await openFeedback(where === 'ausgewählt' ? draft : undefined)
    if (where === 'nur aufgelistet') {
      api.answer(contract.feedback.list, () => ({ value: [summaryOf(draft)] }))
      await store.reload()
    }
    const withdraw = vi.fn()
    expect(await store.leave(withdraw)).toBe(true)
    api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
    api.emit('feedback.sending', { ...status, sending: true })
    await flushPromises()
    expect(store.rows).toEqual([running])
    expect(withdraw).not.toHaveBeenCalled()
    api.answer(contract.feedback.read, () => received)
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(store.pendingIssues).toEqual([issue])
    expect(withdraw).toHaveBeenCalledOnce()
    expect(api.app.focusWindow).toHaveBeenCalledOnce()
    expect(store.staying).toBe(true)
    expect(await store.close()).toBe(false)
  }
)

it.each(['offen', 'gesichert', 'entfernt'])(
  'schützt einen Link bereits während einer zweiten Listenabfrage und übernimmt ihr Ergebnis (%s)',
  async (result) => {
    const { api, store } = await openFeedback()
    api.answer(contract.feedback.list, () => ({ value: [running] }))
    await store.reload()
    const pending = deferred<typeof received>()
    api.answer(contract.feedback.read, () => pending.promise)
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledOnce()
    const list = deferred<Awaited<ReturnType<typeof api.feedback.list>>>()
    api.answer(contract.feedback.list, () => list.promise)
    const loading = store.reload()
    api.answer(contract.feedback.read, () => failure)
    pending.resolve(received)
    await flushPromises()
    expect(store.pendingIssues).toEqual([issue])
    expect(await store.close()).toBe(false)
    const drafts = result === 'entfernt' ? [] : [summaryOf(result === 'offen' ? unclear : published)]
    list.resolve({ value: drafts })
    await loading
    await flushPromises()
    expect(store.pendingIssues).toEqual(result === 'offen' ? [issue] : [])
    expect(await store.close()).toBe(result !== 'offen')
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

async function sending() {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.publish>>>()
  api.answer(contract.feedback.publish, () => pending.promise)
  await store.previewDraft()
  const operation = store.submit('publish', preview.token)
  api.emit('feedback.sending', { ...status, sending: true })
  return { api, store, pending, operation }
}

it.each(['rate-limit', 'feedback-storage'] as const)(
  'verliert die Versandantwort %s nicht beim Nachlesen des Endes',
  async (reason) => {
    const { api, store, pending, operation } = await sending()
    api.emit('feedback.sending', { ...status, sending: false })
    const restored = { ...draft, revision: 3 }
    let first = true
    api.answer(contract.feedback.read, () => {
      if (reason === 'feedback-storage') return { value: unclear }
      if (!first) return { value: restored }
      first = false
      return failure
    })
    pending.resolve({ reason })
    await operation
    await flushPromises()
    expect(store.draft).toEqual(reason === 'feedback-storage' ? unclear : restored)
    expect(store.reason).toBe(reason)
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it('entfernt die Warnung in der Auswahl nach einer zwischenzeitlichen Sicherung im anderen Fenster', async () => {
  const { api, store, pending, operation } = await sending()
  api.emit('feedback.sending', { ...status, sending: false })
  api.answer(contract.feedback.read, () => ({ value: published }))
  pending.resolve({ ok: true, value: { draft: unclear, unsaved: receipt } })
  await operation
  await flushPromises()
  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.pendingIssues).toEqual([])
  expect(store.issue).toEqual(issue)
  expect(store.receipt).toBeUndefined()
  expect(store.draft).toEqual(published)
  expect(await store.close()).toBe(true)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('warnt nach einer bestätigten Löschung vor der verspäteten Versandantwort nicht vor Linkverlust', async () => {
  const { api, store, pending, operation } = await sending()
  expect(await store.close()).toBe(true)
  await store.open()
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  expect(await store.select(draft.id)).toBe(true)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))
  api.emit('feedback.sending', { ...status, registration: 2, sending: false })
  await flushPromises()
  expect(store.removed).toBe(true)
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve({ ok: true, value: { draft: unclear, unsaved: receipt } })
    await operation
    await flushPromises()
    expect(store.pendingIssues).toEqual([])
    expect(store.unsaved()).toBe(false)
    expect(show).not.toHaveBeenCalled()
  } finally {
    stop()
  }
})
