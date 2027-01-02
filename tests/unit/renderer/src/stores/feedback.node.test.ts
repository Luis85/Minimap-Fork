/** Vom lokalen Entwurf über die bestätigte Vorschau bis zum Issue im Feedback-Store (release/08). */
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it, onTestFinished } from 'vitest'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { currentLanguage, m, setLanguage } from '@src/renderer/src/composables/use-i18n'
import { contract } from '@src/shared/contract'
import { refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, issue, mine, none, openFeedback, preview, published, review, unclear } from './feedback.testutil'

const nextToken = '04b2b47a-a91b-44eb-94eb-c92fa1b4b1f1'

it('akzeptiert nur die angezeigte Vorschau und sendet auch bei Doppelklick genau einmal', async () => {
  const { api, store } = await openFeedback(draft)
  await store.submit('publish', preview.token)
  await store.submit('check')
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  await store.previewDraft()
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(draft))
  expect(store.preview).toEqual(preview)
  expect(store.text).toEqual(preview.post)
  store.update({ title: 'Ungeprüft' })
  expect(store.fields).toEqual(draft.fields)
  expect(await store.select()).toBe(false)
  store.edit()
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()

  const token = nextToken
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, token } }))
  await store.previewDraft()
  const pending = deferred<void>()
  api.answer(contract.feedback.publish, async () => {
    await pending.promise
    return { ok: true, value: { draft: published } }
  })
  const sending = store.submit('publish', token)
  await store.submit('publish', token)
  expect(store.activity).toBe('publishing')
  pending.resolve()
  await sending
  expect(store.preview).toBeUndefined()
  expect(store.issue).toEqual(issue)
  expect(store.state).toEqual(published.status)
  expect(store.rows).toMatchObject([{ id: draft.id, state: 'published', revision: published.revision }])
  await store.submit('publish', token)
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token })
  expect(api.app.openExternal).not.toHaveBeenCalled()
  store.openIssue()
  expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: issue.url })
})

it('weist Klicks ohne Zustimmung oder mit dem Token des vorigen Dialogs bei geöffneter neuer Vorschau ab', async () => {
  const { api, store } = await openFeedback(draft)
  await store.previewDraft()
  expect(store.preview?.token).toBe(preview.token)
  expect(await store.close()).toBe(true)
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  api.answer(contract.feedback.preview, () => ({ ok: true, value: { ...preview, token: nextToken } }))
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: published } }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  await store.submit('publish')
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(store.preview?.token).toBe(nextToken)
  await store.submit('publish', nextToken)
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: nextToken })
})

it('verwirft eine verspätete Kontoantwort nach Schließen und erneutem Öffnen desselben Entwurfs', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<{ ok: true; value: typeof preview }>()
  api.answer(contract.feedback.preview, () => pending.promise)
  const first = store.previewDraft()
  expect(await store.close()).toBe(true)
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  pending.resolve({ ok: true, value: preview })
  await first
  expect(store.registration).toBe(2)
  expect(store.preview).toBeUndefined()
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it.each(['gh-missing', 'signed-out', 'offline', 'rate-limit'] as const)(
  'erhält bei %s den kopierbaren Entwurf',
  async (reason) => {
    const { api, store } = await openFeedback(draft)
    api.answer(contract.feedback.preview, () => ({ reason }))
    await store.previewDraft()
    expect(store.reason).toBe(reason)
    const words = m().feedback
    expect(store.message).toBe(reason === 'gh-missing' ? words.missingWindows : words.errors[reason])
    expect(store.draft).toEqual(draft)
    expect(store.canPreview).toBe(true)
    await store.submit('publish', preview.token)
    expect(api.feedback.publish).not.toHaveBeenCalled()
    await store.copy()
    expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(draft.fields.title + '\n\n' + preview.post.body)
    expect(store.copied).toBe(true)
  }
)

it('meldet eine abgewiesene Kopie und bestätigt eine verspätete Kopie nie für anderen Text', async () => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await store.copy()
  expect(store.copied).toBe(false)
  const pending = deferred<{ ok: boolean }>()
  api.answer(contract.clipboard.writeText, () => pending.promise)
  const copying = store.copy()
  expect(await store.select()).toBe(true)
  pending.resolve({ ok: true })
  await copying
  expect(store.copied).toBeUndefined()
})

it('lässt nur die jüngste Kopie über den Hinweis im Dialog entscheiden', async () => {
  const { api, store } = await openFeedback(draft)
  const older = deferred<{ ok: boolean }>()
  api.answer(contract.clipboard.writeText, () => older.promise)
  const first = store.copy()
  api.answer(contract.clipboard.writeText, () => ({ ok: false }))
  await store.copy()
  expect(store.copied).toBe(false)
  older.resolve({ ok: true })
  await first
  expect(store.copied).toBe(false)
})

it.each([
  {
    scenario: 'bei englischer Vorschau verwerfen',
    language: 'en',
    heading: '## Idea',
    staysCopied: false
  },
  {
    scenario: 'bei wortgleicher Vorschau behalten',
    language: 'de',
    heading: '## Idee',
    staysCopied: true
  }
] as const)('Kopierbestätigung $scenario', async ({ language, heading, staysCopied }) => {
  const previousLanguage = currentLanguage()
  onTestFinished(() => setLanguage(previousLanguage))
  setLanguage('de')
  const idea = { ...draft, fields: { ...draft.fields, kind: 'idea' as const } }
  const { title, description } = idea.fields
  const { api, store } = await openFeedback(idea)
  const pending = deferred<{ ok: true; value: typeof preview }>()
  api.answer(contract.feedback.preview, () => pending.promise)

  const previewing = store.previewDraft()
  await store.copy()
  const copiedBeforePreview = store.copied
  const activityBeforePreview = store.activity

  setLanguage(language)
  expect(store.copied).toBe(staysCopied ? true : undefined)
  const response = { ...preview, post: { ...preview.post, title, body: `${heading}\n\n${description}` } }
  pending.resolve({ ok: true, value: response })
  await previewing

  expect(activityBeforePreview).toBe('previewing')
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(`${title}\n\n## Idee\n\n${description}`)
  expect(copiedBeforePreview).toBe(true)
  expect(store.preview).toEqual(response)
  expect(store.text).toEqual(response.post)
  expect(store.copied).toBe(staysCopied ? true : undefined)
})

it('übernimmt nach einer Ablehnung die neue Revision, aber keine frühere Zustimmung', async () => {
  const { api, store } = await openFeedback(draft)
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.publish, () => ({ reason: 'account-changed' }))
  api.answer(contract.feedback.read, () => ({ value: restored }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.reason).toBe('account-changed')
  expect(store.draft).toEqual(restored)
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  await store.previewDraft()
  expect(api.feedback.preview).toHaveBeenLastCalledWith(refOf(restored))
})

it('überschreibt den eigenen Wortlaut beim Nachlesen eines inzwischen fremd geänderten Entwurfs nicht', async () => {
  const { api, store } = await openFeedback(draft)
  const foreign = { ...draft, fields: { ...draft.fields, steps: 'Andere Schritte' }, revision: 2 }
  api.answer(contract.feedback.publish, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: foreign }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.reason).toBe('feedback-changed')
  expect(store.fields).toEqual(draft.fields)
  expect(store.canPreview).toBe(false)
  expect(await store.close()).toBe(false)
  expect(api.feedback.save).not.toHaveBeenCalled()
})

it('lässt nach unklarem Versand bei ausgefallenem Nachlesen keine weitere Vorschau zu', async () => {
  const { api, store } = await openFeedback(draft)
  api.answer(contract.feedback.publish, () => ({ reason: 'unclear' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.message).not.toBe('')
  expect(store.preview).toBeUndefined()
  expect(store.canPreview).toBe(false)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).toHaveBeenCalledOnce()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it('kennt nach gescheiterter Rückstellung und Nachlesefehler den Versandstand erst nach erneutem Öffnen', async () => {
  const { store, api } = await openFeedback(draft)
  api.answer(contract.feedback.publish, () => ({ reason: 'feedback-storage' }))
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.state).toEqual({ kind: 'unclear', post: preview.post })
  expect(store.draft).toEqual(draft)
  expect(store.canPreview).toBe(false)
  expect(store.locked).toBe(true)
  expect(store.rows[0]?.state).toBe('unclear')
  expect(store.text).toEqual(preview.post)
  expect(await store.remove()).toBe(false)
  expect(api.feedback.remove).not.toHaveBeenCalled()
  await store.submit('check')
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  expect(await store.select(draft.id)).toBe(true)
  expect(store.unread).toBeUndefined()
  expect(store.draft).toEqual(unclear)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it('bietet nach Neustart für unklaren Versand nur die Suche an und übernimmt den Treffer erst nach Wahl', async () => {
  const first = await openFeedback(draft)
  first.api.answer(contract.feedback.publish, () => ({ reason: 'unclear' }))
  first.api.answer(contract.feedback.read, () => ({ value: unclear }))
  await first.store.previewDraft()
  await first.store.submit('publish', preview.token)
  expect(first.store.state).toEqual(unclear.status)
  expect(first.api.feedback.reconcile).not.toHaveBeenCalled()
  expect(await first.store.close()).toBe(true)

  const { store, api } = await openFeedback(unclear)
  expect(store.locked).toBe(true)
  expect(store.text).toEqual(preview.post)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review } }))
  await store.submit('check')
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(store.issue).toBeUndefined()
  expect(store.review).toEqual(review)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.decide(mine)
  await store.submit('check')
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: mine })
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(store.issue).toEqual(issue)
  expect(store.draft).toEqual(published)
})

it('behält bei leerer Suche den offenen Versuch und verlangt nach der Freigabe erneut die Vorschau', async () => {
  const { store, api } = await openFeedback(unclear)
  const empty = { ...review, candidates: [] }
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review: empty } }))
  await store.submit('check')
  expect(store.review).toEqual(empty)
  expect(store.draft).toEqual(unclear)
  expect(store.canPreview).toBe(false)
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: restored } }))
  await store.decide(none)
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith({ ...refOf(unclear), decision: none })
  expect(store.reason).toBe('feedback-released')
  expect(store.review).toBeUndefined()
  expect(store.canPreview).toBe(true)
  await store.submit('publish', preview.token)
  await store.previewDraft()
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(restored))
  expect(api.feedback.publish).not.toHaveBeenCalled()
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: { ...published, revision: 5 } } }))
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(restored), token: preview.token })
})

it('behält den noch ungesicherten Link auch bei fehlgeschlagenem Abgleich und sichert ihn ohne erneuten Versand', async () => {
  const { api, store } = await openFeedback(draft)
  const unsaved = { issue, postedBy: preview.post.author }
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: unclear, unsaved } }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.receipt).toEqual(unsaved)
  expect(store.issue).toEqual(issue)
  expect(store.canPreview).toBe(false)
  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-storage' }))
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  await store.submit('check')
  expect(store.receipt).toEqual(unsaved)
  expect(store.issue).toEqual(issue)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.submit('check')
  expect(store.receipt).toBeUndefined()
  expect(store.issue).toEqual(issue)
  expect(store.draft).toEqual(published)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it('hält das erste Fenster nach erfolgloser Suche und fremder Bearbeitung im zweiten Fenster bedienbar', async () => {
  const { store, api } = await openFeedback(unclear)
  const other = useFeedbackStore(createPinia())
  await other.open()
  expect(await other.select(unclear.id)).toBe(true)
  const restored = { ...draft, revision: 3 }
  const edited = { ...draft, fields: { ...draft.fields, description: 'Neue Fassung' }, revision: 4 }
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review } }))
  await other.submit('check')
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: restored } }))
  await other.decide(none)
  api.answer(contract.feedback.save, () => ({ value: edited }))
  other.update({ description: edited.fields.description })
  await flushPromises()
  expect(other.draft).toEqual(edited)

  api.answer(contract.feedback.reconcile, () => ({ reason: 'feedback-changed' }))
  api.answer(contract.feedback.read, () => ({ value: edited }))
  await store.submit('check')
  expect(api.feedback.reconcile).toHaveBeenLastCalledWith(refOf(unclear))
  expect(store.unsaved()).toBe(false)
  expect(await store.select(edited.id)).toBe(true)
  expect(store.draft).toEqual(edited)
  expect(await store.close()).toBe(true)
})
