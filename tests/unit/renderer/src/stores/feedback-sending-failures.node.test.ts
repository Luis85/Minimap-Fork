/** Antworten während eines Versandwechsels und nach einer misslungenen Lektüre (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, unclear } from './feedback.testutil'

const status = { registration: 1, ...refOf(unclear) }
const running = { ...summaryOf(unclear), sending: true } as const
const receipt = { issue }
const copyId = 'c17a8e77-d697-4dea-812f-8ffcc1e4555e'

it.each(['veröffentlicht', 'zurückgestellt'])(
  'holt nach einem Lesefehler die unveränderte Auswahl nach, wenn der Versuch %s wurde',
  async (result) => {
    const { api, store } = await openFeedback(draft)
    await store.previewDraft()
    api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
    api.emit('feedback.sending', { ...status, sending: true })
    await flushPromises()
    expect(store.preview).toBeUndefined()
    expect(store.fields).toEqual(draft.fields)
    const row = result === 'veröffentlicht' ? published : { ...draft, revision: 3 }
    api.answer(contract.feedback.read, () => ({ value: row }))
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(store.draft).toEqual(row)
    expect(store.issue).toEqual(result === 'veröffentlicht' ? issue : undefined)
    expect(store.verifying).toBe(false)
    expect(store.unsaved()).toBe(false)
    expect(store.canPreview).toBe(result === 'zurückgestellt')
    expect(await store.close()).toBe(true)
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)

it.each(['ausgewählt', 'in der Liste'])(
  'beendet die Anzeige %s auch bei einem Lesefehler und zeigt den Link beim erneuten Lesen',
  async (where) => {
    const { api, store } = await openFeedback()
    api.answer(contract.feedback.list, () => ({ value: [running] }))
    await store.reload()
    if (where === 'ausgewählt') {
      api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
      await store.select(unclear.id)
      expect(store.sending).toBe(true)
    }
    api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(store.sending).toBe(false)
    expect(store.rows[0]?.sending).toBeUndefined()
    if (where === 'ausgewählt') {
      expect(store.reason).toBe('feedback-storage')
      api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-changed' }))
      api.answer(contract.feedback.remove, () => ({ reason: 'feedback-changed' }))
      await store.submit('check')
      await store.remove()
      expect(api.feedback.reconcile).not.toHaveBeenCalled()
      expect(api.feedback.remove).not.toHaveBeenCalled()
    }
    api.answer(contract.feedback.read, () => ({ value: published }))
    expect(await store.select(unclear.id)).toBe(true)
    expect(store.issue).toEqual(issue)
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it('schützt die frühere Fassung auch bei Lesefehlern vor einer Suche während des neuen Versands', async () => {
  const { api, store } = await openFeedback(unclear)
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-busy' }))
  api.answer(contract.feedback.remove, () => ({ reason: 'feedback-busy' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...status, revision: 4, sending: true })
  await flushPromises()
  expect(store.draft).toEqual(unclear)
  expect(store.reason).toBe('feedback-storage')
  await store.submit('check')
  expect(await store.remove()).toBe(false)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  const current = { ...published, revision: 5 }
  api.answer(contract.feedback.read, () => ({ value: current }))
  api.emit('feedback.sending', { ...status, revision: 4, sending: false })
  await flushPromises()
  expect(store.issue).toEqual(issue)
  expect(store.sending).toBe(false)
})

it('erhält bei anderem Text sowohl die eigene Kopie als auch den ungesicherten Link', async () => {
  const { api, store } = await openFeedback(draft)
  const fields = { ...draft.fields, title: 'Aus dem ersten Fenster' }
  const post = { ...preview.post, title: fields.title }
  const row = {
    ...unclear,
    revision: 3,
    fields,
    status: { kind: 'unclear', post, attemptedAt: 1_800_000_000_000 }
  } as const
  api.answer(contract.feedback.read, () => ({ value: row, unsaved: receipt }))
  api.emit('feedback.sending', { ...status, revision: row.revision, sending: true })
  api.emit('feedback.sending', { ...status, revision: row.revision, sending: false })
  await flushPromises()
  expect(store.fields).toEqual(draft.fields)
  expect(store.reason).toBe('feedback-changed')
  expect(store.issue).toBeUndefined()
  api.answer(contract.feedback.save, () => ({ value: { ...draft, id: copyId } }))
  store.retry(true)
  await flushPromises()
  expect(store.draft?.id).toBe(copyId)
  expect(store.dirty).toBe(false)
  expect(store.pendingIssues).toEqual([issue])
  expect(await store.close()).toBe(false)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('verliert den ungesicherten Beleg nicht durch eine inzwischen aktualisierte Liste derselben Fassung', async () => {
  const { api, store } = await openFeedback()
  api.answer(contract.feedback.list, () => ({ value: [running] }))
  await store.reload()
  const response = { value: unclear, unsaved: receipt }
  const pending = deferred<typeof response>()
  api.answer(contract.feedback.read, () => pending.promise)
  api.emit('feedback.sending', { ...status, sending: false })
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledWith({ registration: 1, id: unclear.id })
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(unclear)] }))
  await store.reload()
  pending.resolve(response)
  await flushPromises()
  expect(store.pendingIssues).toEqual([issue])
  expect(store.draft).toBeUndefined()
  expect(await store.close()).toBe(false)
})

it('erhält bei gleichzeitiger Löschung den schon versandten Wortlaut ohne eine falsche Verwerfensfrage', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ reason: 'unclear' }>()
  api.answer(contract.feedback.publish, () => pending.promise)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))
  await store.previewDraft()
  const operation = store.submit('publish', preview.token)
  api.emit('feedback.sending', { ...status, sending: true })
  api.emit('feedback.sending', { ...status, sending: false })
  pending.resolve({ reason: 'unclear' })
  await operation
  await flushPromises()
  expect(store.reason).toBe('feedback-removed')
  expect(store.removed).toBe(true)
  expect(store.verifying).toBe(false)
  expect(store.unsaved()).toBe(false)
  expect(store.text).toEqual(preview.post)
  expect(await store.copy()).toBe(true)
  expect(await store.close()).toBe(true)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

async function delayedRead(listed: boolean, answer: { value: FeedbackDraft; unsaved?: typeof receipt }) {
  const { api, store } = await openFeedback()
  if (listed) {
    api.answer(contract.feedback.list, () => ({ value: [summaryOf(draft)] }))
    await store.reload()
  }
  const first = deferred<typeof answer>()
  api.answer(contract.feedback.read, () => first.promise)
  api.emit('feedback.sending', { ...status, sending: true })
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 1, id: draft.id })
  async function deliver() {
    first.resolve(answer)
    await flushPromises()
  }
  return { api, store, deliver }
}

function delayedReceipt(listed: boolean) {
  return delayedRead(listed, { value: unclear, unsaved: receipt })
}

const restored = { ...draft, revision: 3 }

it.each([
  { kind: 'bekannt, veröffentlicht', listed: true, row: published },
  { kind: 'neu, veröffentlicht', listed: false, row: published },
  { kind: 'bekannt, zurückgestellt', listed: true, row: restored },
  { kind: 'neu, zurückgestellt', listed: false, row: restored },
  { kind: 'bekannt, unklar', listed: true, row: unclear },
  { kind: 'neu, unklar', listed: false, row: unclear }
])('übernimmt nach dem Lesefehler am Versandende die verspätet gelesene Fassung ($kind)', async ({ listed, row }) => {
  const { api, store, deliver } = await delayedRead(listed, { value: row })
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...status, sending: false })
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledTimes(2)
  await deliver()
  expect(store.rows).toEqual([summaryOf(row)])
  expect(store.pendingIssues).toEqual([])
  expect(store.draft).toBeUndefined()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(['gelöscht', 'neuer Versuch'] as const)(
  'verwirft die verspätet gelesene Fassung nach einer neueren Meldung (%s)',
  async (change) => {
    const { api, store, deliver } = await delayedRead(true, { value: published })
    api.answer(contract.feedback.read, () => ({
      reason: change === 'gelöscht' ? 'feedback-missing' : 'feedback-storage'
    }))
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledTimes(2)
    if (change === 'neuer Versuch') {
      api.emit('feedback.sending', { ...status, revision: 4, sending: true })
      await flushPromises()
      expect(api.feedback.read).toHaveBeenCalledTimes(3)
    }
    await deliver()
    expect(store.rows).toEqual(change === 'gelöscht' ? [] : [{ ...summaryOf(draft), sending: true }])
    expect(store.pendingIssues).toEqual([])
  }
)

it.each(['bekannt', 'neu'])(
  'schützt den Beleg aus der ersten Lektüre auch nach der Meldung zum Ende (%s)',
  async (kind) => {
    const { api, store, deliver } = await delayedReceipt(kind === 'bekannt')
    api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    await deliver()
    expect(store.pendingIssues).toEqual([issue])
    expect(store.rows).toEqual([summaryOf(unclear)])
    expect(store.draft).toBeUndefined()
    expect(await store.close()).toBe(false)
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it.each(['gelöscht', 'gesichert', 'neuer Versuch'])(
  'holt keinen überholten Link aus einer ersten Lektüre zurück (%s)',
  async (change) => {
    const { api, store, deliver } = await delayedReceipt(false)
    if (change === 'neuer Versuch') {
      api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
      api.emit('feedback.sending', { ...status, revision: 4, sending: true })
    } else {
      api.answer(contract.feedback.read, () =>
        change === 'gelöscht' ? { reason: 'feedback-missing' } : { value: published }
      )
      api.emit('feedback.sending', { ...status, sending: false })
    }
    await flushPromises()
    await deliver()
    expect(store.rows).toEqual(change === 'gesichert' ? [summaryOf(published)] : [])
    expect(store.pendingIssues).toEqual([])
    expect(await store.close()).toBe(true)
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)

it('schützt den Link einer neuen Kennung, während die erste Aktualisierung der Liste wartet', async () => {
  const { api, store, deliver } = await delayedReceipt(false)
  const list = deferred<Awaited<ReturnType<typeof api.feedback.list>>>()
  api.answer(contract.feedback.list, () => list.promise)
  const loading = store.reload()
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...status, sending: false })
  await deliver()
  expect(store.pendingIssues).toEqual([issue])
  expect(await store.close()).toBe(false)
  list.resolve({ value: [summaryOf(unclear)] })
  await loading
  await flushPromises()
  expect(store.pendingIssues).toEqual([issue])
  expect(store.rows).toEqual([summaryOf(unclear)])
  expect(store.draft).toBeUndefined()
  expect(await store.close()).toBe(false)
})

it.each([
  { kind: 'bekannt, veröffentlicht', listed: true, result: 'fehlgeschlagen', row: published },
  { kind: 'neu, veröffentlicht', listed: false, result: 'fehlgeschlagen', row: published },
  { kind: 'bekannt, veröffentlicht', listed: true, result: 'leer', row: published },
  { kind: 'neu, veröffentlicht', listed: false, result: 'leer', row: published },
  { kind: 'bekannt, unklar', listed: true, result: 'fehlgeschlagen', row: unclear },
  { kind: 'neu, unklar', listed: false, result: 'fehlgeschlagen', row: unclear },
  { kind: 'bekannt, unklar', listed: true, result: 'leer', row: unclear },
  { kind: 'neu, unklar', listed: false, result: 'leer', row: unclear }
])('gleicht eine verspätete Fassung mit der Liste ab ($kind, $result)', async ({ listed, result, row }) => {
  const { api, store, deliver } = await delayedRead(listed, { value: row })
  const list = deferred<Awaited<ReturnType<typeof api.feedback.list>>>()
  api.answer(contract.feedback.list, () => list.promise)
  const loading = store.reload()
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  api.emit('feedback.sending', { ...status, sending: false })
  await deliver()
  expect(api.feedback.read).toHaveBeenCalledOnce()
  list.resolve(result === 'leer' ? { value: [] } : { reason: 'feedback-storage' })
  await loading
  await flushPromises()
  // Nur die bereits bekannte höhere Revision macht das Nachlesen am Ende überflüssig.
  expect(api.feedback.read).toHaveBeenCalledTimes(result === 'leer' || row.revision === status.revision ? 2 : 1)
  expect(store.rows).toEqual(result === 'leer' ? [] : [summaryOf(row)])
  expect(store.pendingIssues).toEqual([])
  expect(store.draft).toBeUndefined()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(['gesichert', 'entfernt', 'weiter offen', 'nicht lesbar'] as const)(
  'berücksichtigt die zweite Antwort auch nach einem nachgereichten Beleg (%s)',
  async (change) => {
    const { api, store, deliver } = await delayedReceipt(false)
    const end = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
    api.answer(contract.feedback.read, () => end.promise)
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledTimes(2)
    await deliver()
    expect(store.pendingIssues).toEqual([issue])
    expect(await store.close()).toBe(false)
    const replies = {
      gesichert: { value: published },
      entfernt: { reason: 'feedback-missing' },
      'weiter offen': { value: unclear },
      'nicht lesbar': { reason: 'feedback-storage' }
    } as const
    end.resolve(replies[change])
    await flushPromises()
    const final = change === 'gesichert' || change === 'entfernt'
    expect(store.pendingIssues).toEqual(final ? [] : [issue])
    expect(store.rows).toEqual(change === 'entfernt' ? [] : [summaryOf(final ? published : unclear)])
    expect(store.draft).toBeUndefined()
    expect(await store.close()).toBe(final)
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it.each(['leer', 'fehlgeschlagen'])(
  'verwirft einen verspäteten Beleg erst nach bestätigtem Fehlen in einer jüngeren Liste (%s)',
  async (list) => {
    const { api, store, deliver } = await delayedReceipt(false)
    api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
    api.emit('feedback.sending', { ...status, sending: false })
    await flushPromises()
    api.answer(contract.feedback.list, () => (list === 'leer' ? { value: [] } : { reason: 'feedback-storage' }))
    await store.reload()
    await deliver()
    expect(store.rows).toEqual(list === 'leer' ? [] : [summaryOf(unclear)])
    expect(store.pendingIssues).toEqual(list === 'leer' ? [] : [issue])
    expect(await store.close()).toBe(list === 'leer')
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it('zeigt eine späte Ablehnung auch nach der früheren Zustellung des Versandendes', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ reason: 'rate-limit' }>()
  api.answer(contract.feedback.publish, () => pending.promise)
  await store.previewDraft()
  const operation = store.submit('publish', preview.token)
  expect(await store.close()).toBe(true)
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.read, () => ({ value: restored }))
  api.emit('feedback.sending', { ...status, registration: 2, sending: false })
  await flushPromises()
  expect(store.draft).toEqual(restored)
  pending.resolve({ reason: 'rate-limit' })
  await operation
  await flushPromises()
  expect(store.reason).toBe('rate-limit')
  expect(store.canPreview).toBe(true)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('widerruft die Freigabe zum Schließen bei einem fremden Textkonflikt mit sichtbarem Grund', async () => {
  const { api, store } = await openFeedback(draft)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  const fields = { ...draft.fields, title: 'Neuer Titel' }
  const post = { ...preview.post, title: fields.title }
  const row = { ...published, revision: 4, fields, status: { kind: 'published', post, issue } } as const
  api.answer(contract.feedback.read, () => ({ value: row }))
  api.emit('feedback.sending', { ...status, revision: 3, sending: false })
  await flushPromises()
  expect(store.fields).toEqual(draft.fields)
  expect(withdraw).toHaveBeenCalledOnce()
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(store.reason).toBe('feedback-changed')
  expect(store.staying).toBe(true)
  expect(await store.close()).toBe(false)
})
