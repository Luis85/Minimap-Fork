/** Eine Auswahl gilt nur für die gerade gezeigte Suche nach einem unklaren Versand (release/08). */
import { expect, it } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, hit, issue, mine, none, openFeedback, preview, published, review, unclear } from './feedback.testutil'

const fresh = { ...review, token: '28641b7f-0147-4ab1-b68c-cd3ee037c3be' }
const unsaved = { issue, postedBy: preview.post.author }
const result = { ok: true, value: { draft: unclear, review } } as const

async function searched(offer = review) {
  const { api, store } = await openFeedback(unclear)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: offer } }))
  await store.submit('check')
  expect(store.review).toEqual(offer)
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(store.canPreview).toBe(false)
  return { api, store }
}

it.each([
  { name: 'Wartezeit', offer: { ...review, canRelease: false }, decision: none },
  { name: 'unbekannte Zeit', offer: { ...review, canRelease: false, timeUnknown: true }, decision: none },
  { name: 'fremdes Konto', offer: { ...review, candidates: [{ ...hit, own: false, login: 'mia' }] }, decision: mine },
  { name: 'zugeordnetes Issue', offer: { ...review, candidates: [{ ...hit, assigned: true }] }, decision: mine },
  { name: 'unbekannte Nummer', offer: review, decision: { ...mine, number: 31 } },
  { name: 'alter Token', offer: review, decision: { ...none, token: fresh.token } }
])('verwirft eine ungültige Wahl im Fenster ($name)', async ({ offer, decision }) => {
  const { api, store } = await searched(offer)
  await store.decide(decision)
  expect(store.review).toEqual(offer)
  expect(api.feedback.reconcile).toHaveBeenCalledOnce()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(store.draft).toEqual(unclear)
})

it('lässt die Wahl eines eigenen, noch freien Issues auch ohne genaue Textübereinstimmung genau einmal zu', async () => {
  const { api, store } = await searched({ ...review, canRelease: false, candidates: [{ ...hit, exact: false }] })
  const pending = deferred<void>()
  api.answer(contract.feedback.reconcile, async () => {
    await pending.promise
    return { ok: true, value: { draft: unclear, unsaved } }
  })
  const deciding = store.decide(mine)
  expect(store.review).toBeUndefined()
  expect(store.activity).toBe('checking')
  await store.decide(mine)
  await store.submit('check')
  pending.resolve()
  await deciding
  await store.decide(mine)
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: mine })
  expect(store.receipt).toEqual(unsaved)
  expect(store.issue).toEqual(issue)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('zeigt vor der Freigabe den inzwischen geänderten Treffer und verlangt eine neue Wahl', async () => {
  const { api, store } = await searched({ ...review, candidates: [] })
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: fresh } }))
  await store.decide(none)
  expect(store.reason).toBe('feedback-changed')
  expect(store.review).toEqual(fresh)
  expect(store.canPreview).toBe(false)
  await store.decide(none)
  await store.decide(mine)
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.decide({ ...mine, token: fresh.token })
  expect(store.issue).toEqual(issue)
  expect(store.review).toBeUndefined()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(['expired', 'feedback-changed', 'offline'] as const)(
  'liest nach %s den Beleg derselben Revision',
  async (reason) => {
    const { api, store } = await searched()
    api.answer(contract.feedback.reconcile, () => ({ reason }))
    api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
    await store.decide(mine)
    expect(store.review).toBeUndefined()
    expect(store.receipt).toEqual(unsaved)
    expect(store.text).toEqual(preview.post)
    await store.decide(none)
    expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
    expect(api.feedback.publish).not.toHaveBeenCalled()
  }
)

it('verwirft die Wahl bei erneutem Listenabruf und liest bei gleicher Revision einen neuen Beleg', async () => {
  const { api, store } = await searched()
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(unclear)] }))
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
  await store.reload()
  expect(store.review).toBeUndefined()
  expect(store.issue).toEqual(issue)
  await store.decide(none)
  expect(api.feedback.reconcile).toHaveBeenCalledOnce()
  expect(await store.remove()).toBe(false)
  expect(await store.remove(41)).toBe(false)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  api.answer(contract.feedback.remove, () => ({ value: true }))
  expect(await store.remove(issue.number)).toBe(true)
  expect(api.feedback.remove).toHaveBeenCalledExactlyOnceWith({
    registration: 1,
    ref: refOf(unclear),
    confirmedIssue: issue.number
  })
  expect(store.receipt).toBeUndefined()
})

it('verlangt eine neue Löschbestätigung, wenn der Beleg erst beim Löschen bekannt wird', async () => {
  const { api, store } = await searched()
  api.answer(contract.feedback.remove, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
  expect(await store.remove()).toBe(false)
  expect(store.review).toBeUndefined()
  expect(store.receipt).toEqual(unsaved)
  expect(await store.remove()).toBe(false)
  await store.decide(mine)
  expect(api.feedback.remove).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).toHaveBeenCalledOnce()
})

it('erhält den ungesicherten Link und den Wortlaut nach Fehlern beim Prüfen und Lesen', async () => {
  const { api, store } = await openFeedback(unclear)
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
  await store.select(unclear.id)
  expect(store.receipt).toEqual(unsaved)
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-storage' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.submit('check')
  expect(store.receipt).toEqual(unsaved)
  expect(store.issue).toEqual(issue)
  expect(store.canPreview).toBe(false)
  await store.copy()
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(preview.post.title + '\n\n' + preview.post.body)
})

it.each(['Wechsel', 'Neuwahl', 'Löschen', 'Abbruch', 'Lesefehler', 'neue Suche'])(
  'verwirft die Auswahl bei %s',
  async (action) => {
    const { api, store } = await searched()
    if (action === 'Wechsel') {
      await store.select()
      await store.select(unclear.id)
    } else if (action === 'Neuwahl') await store.select(unclear.id)
    else if (action === 'Löschen') {
      api.answer(contract.feedback.remove, () => ({ value: true }))
      await store.remove()
    } else if (action === 'Abbruch') store.cancelReview()
    else if (action === 'Lesefehler') {
      api.answer(contract.feedback.list, () => ({ reason: 'feedback-storage' }))
      await store.reload()
    } else {
      api.answer(contract.feedback.reconcile, () => ({ reason: 'offline' }))
      await store.submit('check')
    }
    expect(store.review).toBeUndefined()
    await store.decide(none)
    expect(api.feedback.reconcile).toHaveBeenCalledTimes(action === 'neue Suche' ? 2 : 1)
  }
)

it.each(['Abbruch', 'Schließen'])(
  'zeigt die verspätete Auswahl nach %s nicht über der nächsten Suche',
  async (action) => {
    const { api, store } = await searched()
    const pending = deferred<typeof result>()
    api.answer(contract.feedback.reconcile, () => pending.promise)
    const checking = store.submit('check')
    expect(store.review).toBeUndefined()
    if (action === 'Abbruch') store.cancelReview()
    else {
      await store.close()
      await store.open()
      await store.select(draft.id)
    }
    api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: fresh } }))
    await store.submit('check')
    pending.resolve(result)
    await checking
    expect(store.review).toEqual(fresh)
    await store.decide(none)
    expect(api.feedback.reconcile).toHaveBeenCalledTimes(3)
  }
)
