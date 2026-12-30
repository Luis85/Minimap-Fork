/** Eine Versandmeldung kann anderen Rückfragen und sogar ihrer direkten Antwort zuvorkommen (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { m } from '@src/renderer/src/composables/use-i18n'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { onWindowNotice } from '@src/renderer/src/frame/window-notices'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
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

it('schützt den Beleg einer anderen Rückmeldung noch vor der eigenen Versandantwort', async () => {
  const { api, store, pending, operation } = await sending()
  const other = { ...unclear, id: '84afb875-96f9-4add-ac08-91eab831e4cb' }
  const restored = { ...draft, revision: 3 }
  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, ({ id }) =>
    id === other.id ? { ...received, value: other } : { value: restored }
  )

  api.emit('feedback.sending', { ...status, sending: false })
  await flushPromises()
  expect(api.feedback.read).not.toHaveBeenCalled()
  api.emit('feedback.sending', { registration: status.registration, ...refOf(other), sending: false })
  await flushPromises()

  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: status.registration, id: other.id })
  expect(store.pendingIssues).toEqual([issue])
  expect(store.draft).toEqual(draft)
  expect(store.issue).toBeUndefined()
  expect(store.preview).toEqual(preview)
  expect(store.activity).toBe('publishing')

  pending.resolve({ reason: 'rate-limit' })
  await operation
  await flushPromises()

  expect(store.draft).toEqual(restored)
  expect(store.reason).toBe('rate-limit')
  expect(store.issue).toBeUndefined()
  expect(store.pendingIssues).toEqual([issue])
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('liest den eigenen unklaren Versuch nach bereits gemeldetem Versandende nur einmal', async () => {
  const { api, store, pending, operation } = await sending()
  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  api.emit('feedback.sending', { ...status, sending: false })
  pending.resolve({ reason: 'unclear' })
  await operation
  await flushPromises()
  expect(store.draft).toEqual(unclear)
  expect(store.sending).toBe(false)
  expect(store.verifying).toBe(false)
  expect(api.feedback.read).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it.each(['spätes Ende', 'Lesefehler', 'alte Fassung', 'noch unterwegs'])(
  'liest nach eigener unklarer Antwort den bestätigten Link dennoch nach (%s)',
  async (timing) => {
    const { api, store, pending, operation } = await sending()
    api.feedback.read.mockClear()
    const first = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
    api.answer(contract.feedback.read, () =>
      api.feedback.read.mock.calls.length === 1 ? first.promise : { value: published }
    )
    const end = () => api.emit('feedback.sending', { ...status, sending: false })
    if (timing !== 'spätes Ende') end()
    pending.resolve({ reason: 'unclear' })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledOnce()
    if (timing === 'spätes Ende') end()
    if (timing === 'Lesefehler') first.resolve(failure)
    else if (timing === 'alte Fassung') first.resolve({ value: draft })
    else if (timing === 'noch unterwegs') first.resolve({ value: unclear, sending: true })
    else first.resolve({ value: unclear })
    await operation
    await flushPromises()
    expect(store.draft).toEqual(published)
    expect(store.issue).toEqual(issue)
    expect(store.sending).toBe(false)
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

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

async function reopenWhileSending(...otherDrafts: FeedbackDraft[]) {
  const { api, store, pending, operation } = await sending()
  expect(await store.close()).toBe(true)
  const registration = 2
  api.answer(contract.feedback.open, () => ({
    value: { registration, version: '1.2.3', drafts: [running, ...otherDrafts.map(summaryOf)] }
  }))
  await store.open()
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  expect(await store.select(draft.id)).toBe(true)
  expect(store.sending).toBe(true)

  async function end(reply: ReturnType<typeof api.feedback.read> | Awaited<ReturnType<typeof api.feedback.read>>) {
    api.feedback.read.mockClear()
    api.answer(contract.feedback.read, () => reply)
    api.emit('feedback.sending', { ...status, registration, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: unclear.id })
  }

  async function failToRestore() {
    pending.resolve(failure)
    await operation
    await flushPromises()
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }

  return { api, store, end, failToRestore }
}

it.each(['nach dem Nachlesen', 'während des Nachlesens'])(
  'zeigt nach Wiederöffnung den Profilfehler des unveränderten Versuchs (%s)',
  async (when) => {
    const { api, store, end, failToRestore } = await reopenWhileSending()
    const read = deferred<{ value: FeedbackDraft }>()
    await end(read.promise)

    if (when === 'während des Nachlesens') {
      expect(store.activity).toBe('reading')
      await failToRestore()
      read.resolve({ value: unclear })
      await flushPromises()
    } else {
      read.resolve({ value: unclear })
      await flushPromises()
      expect(store.activity).toBeUndefined()
      expect(store.reason).toBeUndefined()
      await failToRestore()
    }

    expect(store.draft).toEqual(unclear)
    expect(store.sending).toBe(false)
    expect(store.issue).toBeUndefined()
    expect(store.pendingIssues).toEqual([])
    expect(store.reason).toBe(failure.reason)
    expect(store.message).toBe(m().feedback.errors[failure.reason])
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it.each([
  { outcome: 'gesicherter Link', reply: { value: published }, expectedIssue: issue, expectedPending: [] },
  { outcome: 'ungesicherter Link', reply: received, expectedIssue: issue, expectedPending: [issue] },
  { outcome: 'neuere unklare Fassung', reply: { value: { ...unclear, revision: 4 } }, expectedPending: [] }
])('behält nach Wiederöffnung den neueren Stand bei ($outcome)', async ({ reply, expectedIssue, expectedPending }) => {
  const { store, end, failToRestore } = await reopenWhileSending()
  await end(reply)
  expect(store.draft).toEqual(reply.value)
  expect(store.issue).toEqual(expectedIssue)

  await failToRestore()

  expect(store.draft).toEqual(reply.value)
  expect(store.issue).toEqual(expectedIssue)
  expect(store.pendingIssues).toEqual(expectedPending)
  expect(store.reason).toBeUndefined()
})

it('lässt die Auswahl eines anderen Entwurfs nach dem Profilfehler bestehen', async () => {
  const other = { ...draft, id: '84afb875-96f9-4add-ac08-91eab831e4cb' }
  const { api, store, end, failToRestore } = await reopenWhileSending(other)
  await end({ value: unclear })
  api.answer(contract.feedback.read, ({ id }) => ({ value: id === other.id ? other : unclear }))
  expect(await store.select(other.id)).toBe(true)

  await failToRestore()

  expect(store.draft).toEqual(other)
  expect(store.reason).toBeUndefined()
})

it('lässt einen nach Wiederöffnung bewusst gelöschten Versuch entfernt', async () => {
  const { api, store, end, failToRestore } = await reopenWhileSending()
  await end({ value: unclear })
  api.answer(contract.feedback.remove, () => ({ value: true }))
  expect(await store.remove()).toBe(true)
  expect(api.feedback.remove).toHaveBeenCalledOnce()
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))

  await failToRestore()

  expect(store.draft).toBeUndefined()
  expect(store.rows).toEqual([])
  expect(store.pendingIssues).toEqual([])
  expect(store.reason).toBeUndefined()
})
