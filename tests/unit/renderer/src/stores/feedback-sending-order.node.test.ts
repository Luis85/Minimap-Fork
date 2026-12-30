/** Versandereignisse, die ältere Antworten des Feedbackdialogs überholen (release/08). */
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { afterEach, expect, it } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { contract } from '@src/shared/contract'
import type { FeedbackRow } from '@src/shared/contract/feedback'
import { deferred } from '@tests/support/deferred'
import { fakeApi, useFakeApi, type FakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { issue, published, unclear } from './feedback.testutil'

const registration = 7
const staleRegistration = 6
const liveRow = { ...summaryOf(unclear), sending: true } as const
const receipt = { issue }

type OpenReply = Awaited<ReturnType<FakeApi['feedback']['open']>>
type ReadReply = Awaited<ReturnType<FakeApi['feedback']['read']>>
type ListReply = Awaited<ReturnType<FakeApi['feedback']['list']>>

function openingReply(drafts: FeedbackRow[]) {
  return { value: { registration, version: '1.2.3', drafts } }
}

function setup(drafts: FeedbackRow[] = []) {
  const api = useFakeApi(createFakeApi())
  api.answer(contract.feedback.open, () => openingReply(drafts))
  api.answer(contract.feedback.close, () => true)
  const store = useFeedbackStore(createPinia())
  return { api, store }
}

function reportSending(revision: number, sending: boolean, registered = registration) {
  fakeApi().emit('feedback.sending', { registration: registered, id: unclear.id, revision, sending })
}

afterEach(() => {
  const { feedback } = fakeApi()
  expect(feedback.publish).not.toHaveBeenCalled()
  expect(feedback.reconcile).not.toHaveBeenCalled()
})

it('zeigt den veröffentlichten Eintrag, wenn das Versandende die Öffnungsantwort überholt', async () => {
  const { api, store } = setup()
  const snapshot = deferred<OpenReply>()
  api.answer(contract.feedback.open, () => snapshot.promise)
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published)] }))
  api.answer(contract.feedback.read, () => ({ value: published }))

  const opening = store.open()
  reportSending(unclear.revision, false)
  snapshot.resolve(openingReply([liveRow]))
  await opening
  await flushPromises()

  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.draft).toBeUndefined()
})

it('ignoriert das Ende einer alten Anmeldung beim Öffnen und Versandereignisse im Wiederherstellungsdialog', async () => {
  const { api, store } = setup()
  api.answer(contract.feedback.open, () => ({
    value: { ...openingReply([liveRow]).value, registration: staleRegistration }
  }))
  await store.open()
  expect(await store.close()).toBe(true)

  const snapshot = deferred<OpenReply>()
  api.answer(contract.feedback.open, () => snapshot.promise)
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published)] }))
  api.answer(contract.feedback.read, () => ({ value: published }))
  const opening = store.open()
  reportSending(unclear.revision, false, staleRegistration)
  snapshot.resolve(openingReply([liveRow]))
  await opening
  await flushPromises()

  expect(store.rows).toEqual([liveRow])
  expect(await store.close()).toBe(true)

  const recoveryRegistration = registration + 1
  api.answer(contract.feedback.open, () => ({ reason: 'feedback-corrupt', registration: recoveryRegistration }))
  await store.open()
  reportSending(unclear.revision, true, recoveryRegistration)
  reportSending(unclear.revision, false, recoveryRegistration)
  await flushPromises()

  expect(store.recoveryReason).toBe('feedback-corrupt')
  expect(store.rows).toEqual([])
  expect(store.sending).toBe(false)
})

it('liest nach verspäteter Auswahl erneut und schützt den ungesicherten Beleg derselben Revision', async () => {
  const { api, store } = setup([liveRow])
  await store.open()
  const snapshot = deferred<ReadReply>()
  api.answer(contract.feedback.read, () => snapshot.promise)
  const selecting = store.select(unclear.id)
  expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: unclear.id })

  api.answer(contract.feedback.list, () => ({ value: [summaryOf(unclear)] }))
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved: receipt }))
  reportSending(unclear.revision, false)
  snapshot.resolve({ value: unclear, sending: true })
  await selecting
  await flushPromises()

  expect(store.draft).toEqual(unclear)
  expect(store.sending).toBe(false)
  expect(store.rows).toEqual([summaryOf(unclear)])
  expect(store.issue).toEqual(issue)
  expect(store.unsaved()).toBe(true)
  expect(await store.close()).toBe(false)

  api.answer(contract.feedback.read, () => ({ value: unclear }))
  expect(await store.select(unclear.id)).toBe(true)
  expect(store.issue).toEqual(issue)
  expect(await store.close()).toBe(false)
})

it('hält die veröffentlichte Zeile, wenn das Versandende eine laufende Listenabfrage überholt', async () => {
  const { api, store } = setup([liveRow])
  await store.open()
  const snapshot = deferred<ListReply>()
  api.answer(contract.feedback.list, () => snapshot.promise)
  const reloading = store.reload()

  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published)] }))
  api.answer(contract.feedback.read, () => ({ value: published }))
  reportSending(unclear.revision, false)
  await flushPromises()
  snapshot.resolve({ value: [liveRow] })
  await reloading
  await flushPromises()

  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.draft).toBeUndefined()
})

it('behält den Beleg nach falscher Anmeldung, älterer Fassung und verspätetem Versandbeginn', async () => {
  const current = { ...unclear, revision: unclear.revision + 1 }
  const row = summaryOf(current)
  const { api, store } = setup([row])
  api.answer(contract.feedback.read, () => ({ value: current }))
  await store.open()
  expect(await store.select(current.id)).toBe(true)

  api.answer(contract.feedback.list, () => ({ value: [{ ...row, sending: true }] }))
  api.answer(contract.feedback.read, () => ({ value: current, sending: true }))
  reportSending(current.revision, true)
  await flushPromises()
  expect(store.sending).toBe(true)
  expect(store.rows.find(({ id }) => id === current.id)?.sending).toBe(true)

  api.answer(contract.feedback.list, () => ({ value: [row] }))
  api.answer(contract.feedback.read, () => ({ value: current, unsaved: receipt }))
  reportSending(current.revision, false)
  await flushPromises()
  expect(store.sending).toBe(false)
  expect(store.issue).toEqual(issue)

  api.answer(contract.feedback.list, () => ({ value: [{ ...row, sending: true }] }))
  api.answer(contract.feedback.read, () => ({ value: current, sending: true }))
  for (const [revision, registered] of [
    [current.revision, staleRegistration],
    [unclear.revision, registration],
    [current.revision, registration]
  ] as const) {
    reportSending(revision, true, registered)
    await flushPromises()
    expect(store.sending).toBe(false)
    expect(store.rows).toEqual([row])
    expect(store.issue).toEqual(issue)
    expect(store.unsaved()).toBe(true)
  }
})

it('verlangt zuerst den bestätigten Beitrag, wenn die Liste beim Versandende schon weiter ist', async () => {
  const { api, store } = setup([liveRow])
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  await store.open()
  expect(await store.select(unclear.id)).toBe(true)
  expect(store.sending).toBe(true)
  const snapshot = deferred<ListReply>()
  api.answer(contract.feedback.list, () => snapshot.promise)
  const reloading = store.reload()
  reportSending(unclear.revision, false)
  await flushPromises()
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  snapshot.resolve({ value: [summaryOf(published)] })
  await reloading
  await flushPromises()

  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.reason).toBe('feedback-storage')
  expect(store.sending).toBe(false)
  expect(store.verifying).toBe(true)
  await store.submit('check')
  await store.remove()
  expect(api.feedback.remove).not.toHaveBeenCalled()

  api.answer(contract.feedback.read, () => ({ value: published }))
  expect(await store.select(unclear.id)).toBe(true)
  expect(store.issue).toEqual(issue)
  expect(store.verifying).toBe(false)
  expect(store.unsaved()).toBe(false)
})
