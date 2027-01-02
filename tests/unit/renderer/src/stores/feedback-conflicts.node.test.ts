/** Bewahrt den angezeigten Feedbackentwurf bei Änderungen in einem anderen Fenster (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, unclear } from './feedback.testutil'

const foreign = {
  ...draft,
  revision: draft.revision + 1,
  fields: { ...draft.fields, description: 'Beschreibung aus dem anderen Fenster', steps: 'Andere Schritte' }
}
const conflicts = [
  { reason: 'feedback-missing', reply: { reason: 'feedback-missing' }, rows: [] },
  { reason: 'feedback-changed', reply: { value: foreign }, rows: [summaryOf(foreign)] }
] as const

async function expectRescuable({ api, store }: Awaited<ReturnType<typeof openFeedback>>, reason: string) {
  expect(store.reason).toBe(reason)
  expect(store.fields).toEqual(draft.fields)
  expect(store.dirty).toBe(true)
  expect(store.canPreview).toBe(false)
  expect(store.preview).toBeUndefined()
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(await store.close()).toBe(false)
  expect(api.feedback.close).not.toHaveBeenCalled()
  expect(api.feedback.save).not.toHaveBeenCalled()

  const rescued = { ...draft, id: '7d9bec7c-3600-493d-97fe-517e46daeb3b' }
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...rescued, fields: edit.fields } }))
  store.retry(true)
  await flushPromises()
  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration: 1,
    sequence: 1,
    edit: { fields: draft.fields }
  })
  expect(store.draft).toEqual(rescued)
  expect(store.fields).toEqual(draft.fields)
  expect(store.unsaved()).toBe(false)
  expect(store.canPreview).toBe(true)
  expect(await store.close()).toBe(true)
}

it.each(conflicts)('rettet den angezeigten Entwurf nach $reason bei der Vorschau', async ({ reason, reply }) => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  api.answer(contract.feedback.preview, () => ({ reason }))
  api.answer(contract.feedback.read, () => reply)

  await store.previewDraft()

  await expectRescuable(dialog, reason)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
})

it.each(conflicts)('rettet den angezeigten Entwurf nach $reason beim Aktualisieren der Liste', async (conflict) => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  api.answer(contract.feedback.list, () => ({ value: [...conflict.rows] }))
  api.answer(contract.feedback.read, () => conflict.reply)

  await store.reload()

  expect(api.feedback.list).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
  expect(store.rows).toEqual(conflict.rows)
  await expectRescuable(dialog, conflict.reason)
  expect(api.feedback.preview).not.toHaveBeenCalled()
})

it.each(conflicts)('rettet den angezeigten Entwurf nach $reason beim erneuten Auswählen', async ({ reason, reply }) => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, () => reply)

  expect(await store.select(draft.id)).toBe(false)

  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 1, id: draft.id })
  await expectRescuable(dialog, reason)
  expect(api.feedback.preview).not.toHaveBeenCalled()
})

it('rettet den angezeigten Entwurf, wenn er beim Löschen schon fehlt', async () => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  api.answer(contract.feedback.remove, () => ({ reason: 'feedback-missing' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))

  expect(await store.remove()).toBe(false)

  expect(api.feedback.remove).toHaveBeenCalledExactlyOnceWith({ registration: 1, ref: refOf(draft) })
  await expectRescuable(dialog, 'feedback-missing')
  expect(api.feedback.preview).not.toHaveBeenCalled()
})

it('zeigt den Link, wenn nach abgewiesener Vorschau derselbe Text schon veröffentlicht ist', async () => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: published }))

  await store.previewDraft()

  expect(store.issue).toEqual(issue)
  expect(store.state).toEqual(published.status)
  expect(store.fields).toEqual(draft.fields)
  expect(store.unsaved()).toBe(false)
  expect(store.canPreview).toBe(false)
  expect(store.preview).toBeUndefined()
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
  expect(api.feedback.publish).not.toHaveBeenCalled()
  store.openIssue()
  expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: issue.url })
})

it('verwirft die ausstehende Konfliktlektüre nach erneutem Öffnen desselben Entwurfs', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ value: typeof foreign }>()
  const current = {
    ...foreign,
    revision: foreign.revision + 1,
    fields: { ...foreign.fields, steps: 'Neuere Schritte' }
  }
  api.feedback.read.mockClear()
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, ({ registration }) => (registration === 1 ? pending.promise : { value: current }))

  const checking = store.previewDraft()
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 1, id: draft.id })
  await store.dispose()
  api.answer(contract.feedback.open, () => ({
    value: { registration: 2, version: '1.2.3', drafts: [summaryOf(current)] }
  }))
  await store.open()
  expect(await store.select(current.id)).toBe(true)
  pending.resolve({ value: foreign })
  await checking

  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
  expect(store.registration).toBe(2)
  expect(store.fields).toEqual(current.fields)
  expect(store.draft).toEqual(current)
  expect(store.rows).toEqual([summaryOf(current)])
  expect(store.reason).toBeUndefined()
  expect(store.unsaved()).toBe(false)
  expect(store.canPreview).toBe(true)
})

it('behält beim abgelehnten Schließen die Sperre der ausstehenden Konfliktlektüre', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ value: typeof published }>()
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => pending.promise)
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-changed' }))
  const check = store.previewDraft()
  await flushPromises()
  expect(await store.close()).toBe(false)
  store.update({ description: 'Neuer Zusatz nach der Rückfrage' })
  await flushPromises()
  pending.resolve({ value: published })
  await check
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(store.issue).toEqual(issue)
  expect(store.unsaved()).toBe(false)
})

it('erklärt den Widerruf, wenn das offene Nachlesen erst nach der Zustimmung fremden Text findet', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ value: typeof foreign }>()
  api.answer(contract.feedback.read, () => pending.promise)
  const reading = store.select(draft.id)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  pending.resolve({ value: foreign })
  expect(await reading).toBe(false)
  expect(withdraw).toHaveBeenCalledOnce()
  expect(store.fields).toEqual(draft.fields)
  expect(api.app.focusWindow).toHaveBeenCalledOnce()
  expect(store.staying).toBe(true)
})

it('holt das Fenster für einen späteren, unabhängigen Aufruf nicht nachträglich nach vorn', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ value: typeof draft }>()
  api.answer(contract.feedback.read, () => pending.promise)
  const reading = store.select(draft.id)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  pending.resolve({ value: draft })
  expect(await reading).toBe(true)
  api.answer(contract.feedback.read, () => ({ value: foreign }))
  expect(await store.select(draft.id)).toBe(false)
  expect(withdraw).toHaveBeenCalledOnce()
  expect(store.unsaved()).toBe(true)
  expect(api.app.focusWindow).not.toHaveBeenCalled()
  expect(store.staying).toBe(false)
})

it('liest nach gescheiterter Konfliktlektüre den offenen Versand vor jeder Rettung als Kopie nach', async () => {
  const { api, store } = await openFeedback(draft)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  api.answer(contract.feedback.preview, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.previewDraft()
  expect(withdraw).toHaveBeenCalledOnce()
  store.retry(true)
  expect(api.feedback.save).not.toHaveBeenCalled()
  expect(await store.close()).toBe(false)
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(unclear)] }))
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  await store.reload()
  expect(store.draft).toEqual(unclear)
  expect(store.unsaved()).toBe(false)
  expect(store.canPreview).toBe(false)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.submit('check')
  expect(store.issue).toEqual(issue)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('schützt nach abgewiesener Zustimmung die eigene Fassung auch bei gescheiterter Konfliktlektüre', async () => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.publish, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  api.answer(contract.feedback.read, () => ({ value: foreign }))
  expect(await store.select(draft.id)).toBe(false)
  expect(store.fields).toEqual(draft.fields)
  expect(store.reason).toBe('feedback-changed')
  expect(store.unsaved()).toBe(true)
  expect(store.locked).toBe(false)
  expect(await store.close()).toBe(false)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it.each(['beim Nachlesen', 'in der Liste'])('erkennt die fremde Löschung %s nach unklarem Versand', async (step) => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.publish, () => ({ reason: 'unclear' }))
  api.answer(contract.feedback.read, () =>
    step === 'beim Nachlesen' ? { reason: 'feedback-missing' } : { reason: 'feedback-storage' }
  )
  await store.previewDraft()
  await store.submit('publish', preview.token)
  if (step === 'in der Liste') {
    expect(store.reason).toBe('feedback-storage')
    api.answer(contract.feedback.list, () => ({ value: [] }))
    await store.reload()
  }
  expect(store.rows).toEqual([])
  expect(store.reason).toBe('feedback-removed')
  expect(store.unread).toEqual(preview.post)
  expect(store.text).toEqual(preview.post)
  expect(store.canPreview).toBe(false)
  expect(await store.remove()).toBe(false)
  await store.submit('check')
  await store.submit('publish', preview.token)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(await store.close()).toBe(true)
})

it('verhindert nach fremder Löschung auch einen verspäteten Klick auf die Suche oder auf Löschen', async () => {
  const { api, store } = await openFeedback(unclear)
  api.answer(contract.feedback.list, () => ({ value: [] }))
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-missing' }))
  api.answer(contract.feedback.remove, () => ({ reason: 'feedback-missing' }))
  await store.reload()
  await store.submit('check')
  expect.soft(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(await store.remove()).toBe(false)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(store.text).toEqual(preview.post)
  expect(await store.select()).toBe(true)
  expect(store.reason).toBeUndefined()
})

it('lässt nach fremder Löschung eines anderen Eintrags den ausgewählten Entwurf unverändert', async () => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))
  expect(await store.select('c4f64448-6b16-4391-9c4a-560fbf8baec1')).toBe(false)
  expect(store.reason).toBe('feedback-gone')
  expect(store.draft).toEqual(draft)
  expect(store.rows).toEqual([summaryOf(draft)])
  expect(store.canPreview).toBe(true)
  expect(store.dirty).toBe(false)
})
