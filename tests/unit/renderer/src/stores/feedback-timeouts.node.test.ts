/** Ausbleibende IPC-Antworten und erneute Auswahl im Feedback-Dialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it } from 'vitest'
import { m } from '@src/renderer/src/composables/use-i18n'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { useFeedbackStore } from '@src/renderer/src/stores/feedback'
import { contract } from '@src/shared/contract'
import { FEEDBACK_LIMITS, refOf } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import {
  draft,
  issue,
  mine,
  openFeedback,
  preview,
  published,
  review,
  unclear,
  withDeadline
} from './feedback.testutil'

it('gibt nach ausgebliebener Öffnungsantwort den Dialog für einen neuen Ladeversuch frei', async () => {
  const api = useFakeApi(createFakeApi())
  const store = useFeedbackStore(createPinia())
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.open>>>()
  api.answer(contract.feedback.open, () => pending.promise)

  const { operation, deadline } = withDeadline(() => store.open())
  expect(store.activity).toBe('loading')
  deadline.abort()
  await operation
  expect(store.activity).toBeUndefined()
  expect(store.registration).toBeUndefined()
  expect(store.reason).toBe('unconfirmed')
  expect(store.message).toBe(m().feedback.unconfirmed)
  expect(api.feedback.close).not.toHaveBeenCalled()

  api.answer(contract.feedback.open, () => ({ value: { registration: 2, version: '2', drafts: [] } }))
  await store.open()
  expect(store.registration).toBe(2)
  expect(store.reason).toBeUndefined()
  expect(api.feedback.open).toHaveBeenCalledTimes(2)
})

it('meldet nach erneutem Öffnen ausschließlich die verspätet gelieferte alte Registrierung ab', async () => {
  const api = useFakeApi(createFakeApi())
  const store = useFeedbackStore(createPinia())
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.open>>>()
  api.answer(contract.feedback.open, () => pending.promise)
  api.answer(contract.feedback.close, () => true)

  const { operation, deadline } = withDeadline(() => store.open())
  deadline.abort()
  await operation

  const rows = [{ ...refOf(draft), title: draft.fields.title, updatedAt: draft.updatedAt, state: 'draft' as const }]
  api.answer(contract.feedback.open, () => ({ value: { registration: 2, version: '2', drafts: rows } }))
  await store.open()
  pending.resolve({ value: { registration: 1, version: '1', drafts: [] } })
  await flushPromises()

  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
  expect(store.registration).toBe(2)
  expect(store.version).toBe('2')
  expect(store.rows).toEqual(rows)
  api.answer(contract.feedback.read, () => ({ value: draft }))
  expect(await store.select(draft.id)).toBe(true)
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 2, id: draft.id })
})

it('gibt nach der Vorschaufrist eine neue Vorschau frei und ignoriert den alten Wortlaut und Klick', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.preview>>>()
  api.answer(contract.feedback.preview, () => pending.promise)

  const { operation, deadline } = withDeadline(() => store.previewDraft())
  expect(store.activity).toBe('previewing')
  deadline.abort()
  await operation
  expect(store.activity).toBeUndefined()
  expect(store.reason).toBe('unconfirmed')
  expect(store.draft).toEqual(draft)
  expect(store.preview).toBeUndefined()
  expect(store.canPreview).toBe(true)
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()

  const next = {
    token: '04b2b47a-a91b-44eb-94eb-c92fa1b4b1f1',
    post: { ...preview.post, author: { id: 9, login: 'mia' } }
  }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: next }))
  await store.previewDraft()
  pending.resolve({ ok: true, value: preview })
  await flushPromises()
  expect(store.preview).toEqual(next)
  expect(store.text).toEqual(next.post)
  expect(store.reason).toBeUndefined()
  expect(api.feedback.preview.mock.calls).toEqual([[refOf(draft)], [refOf(draft)]])
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('liest nach unbeantwortetem Versand den unklaren Profilstand und sucht erst auf Klick', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.publish>>>()
  api.feedback.read.mockClear()
  api.answer(contract.feedback.publish, () => pending.promise)
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  await store.previewDraft()

  const { operation, deadline } = withDeadline(() => store.submit('publish', preview.token))
  expect(store.activity).toBe('publishing')
  expect(api.feedback.read).not.toHaveBeenCalled()
  deadline.abort()
  await operation
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 1, id: draft.id })
  expect(store.activity).toBeUndefined()
  expect(store.state).toEqual(unclear.status)
  expect(store.rows).toMatchObject([{ ...refOf(unclear), state: 'unclear' }])
  expect(store.preview).toBeUndefined()
  expect(store.canPreview).toBe(false)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).toHaveBeenCalledOnce()

  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: published } }))
  await store.submit('check')
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(store.issue).toEqual(issue)
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
})

it('zeigt nach unbeantworteter Suche den im Profil gesicherten Link ohne weiteren Versand', async () => {
  const { api, store } = await openFeedback(unclear)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.reconcile>>>()
  api.feedback.read.mockClear()
  api.answer(contract.feedback.reconcile, () => pending.promise)
  api.answer(contract.feedback.read, () => ({ value: published }))

  const { operation, deadline } = withDeadline(() => store.submit('check'))
  expect(store.activity).toBe('checking')
  expect(api.feedback.read).not.toHaveBeenCalled()
  deadline.abort()
  await operation

  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 1, id: unclear.id })
  expect(store.activity).toBeUndefined()
  expect(store.state).toEqual(published.status)
  expect(store.rows).toMatchObject([{ ...refOf(published), state: 'published' }])
  expect(store.issue).toEqual(issue)
  expect(store.reason).toBeUndefined()
  await store.submit('check')
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(unclear))
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('zeigt den noch nicht im Profil gesicherten Link nach Rückkehr aus der Liste wieder an', async () => {
  const { api, store } = await openFeedback(draft)
  const unsaved = { issue, postedBy: preview.post.author }
  api.answer(contract.feedback.publish, () => ({ ok: true, value: { draft: unclear, unsaved } }))
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(store.issue).toEqual(issue)

  expect(await store.select()).toBe(true)
  expect(store.draft).toBeUndefined()
  expect(store.rows).toMatchObject([{ ...refOf(unclear), state: 'unclear' }])
  expect(store.issue).toBeUndefined()
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  expect(await store.select(unclear.id)).toBe(true)
  expect(store.receipt).toEqual(unsaved)
  expect(store.issue).toEqual(issue)
  expect(store.canPreview).toBe(false)
  store.openIssue()
  expect(api.app.openExternal).toHaveBeenCalledExactlyOnceWith({ url: issue.url })
  expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(draft), token: preview.token })
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('speichert einzeln zulässige Felder mit zu langem Gesamttext und sperrt die Vorschau bis zur Kürzung', async () => {
  const { api, store } = await openFeedback(draft)
  const description = 'ü'.repeat(40_000)
  const steps = 'ä'.repeat(30_000)
  const words = m().feedback
  const prefix = `## ${words.problem}\n\n${description}\n\n## ${words.steps}\n\n`
  api.answer(contract.feedback.save, ({ sequence, edit }) => ({
    value: { ...draft, revision: draft.revision + sequence, fields: edit.fields }
  }))

  store.update({ description, steps })
  await flushPromises()
  expect(store.draft?.fields).toMatchObject({ description, steps })
  expect(store.unsaved()).toBe(false)
  expect(store.ready).toBe(true)
  expect(store.text.body).toBe(prefix + steps)
  expect(store.tooLarge).toBe(true)
  expect(store.canPreview).toBe(false)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  await store.copy()
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(draft.fields.title + '\n\n' + prefix + steps)

  const shortened = steps.slice(0, FEEDBACK_LIMITS.body - prefix.length)
  store.update({ steps: shortened })
  await flushPromises()
  expect(store.text.body).toHaveLength(FEEDBACK_LIMITS.body)
  expect(store.tooLarge).toBe(false)
  expect(store.canPreview).toBe(true)
  const next = { ...preview, post: { ...preview.post, body: prefix + shortened } }
  api.answer(contract.feedback.preview, () => ({ ok: true, value: next }))
  await store.previewDraft()
  expect(store.preview).toEqual(next)
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith({ id: draft.id, revision: draft.revision + 2 })
})

it('erkennt einen zu langen Titel aus einem älteren Profil vor der Kontoabfrage und lässt ihn kopieren', async () => {
  const title = 'ä'.repeat(255) + '🙂'
  const { store, api } = await openFeedback({ ...draft, fields: { ...draft.fields, title } })
  expect(store.tooLarge).toBe(true)
  expect(store.canPreview).toBe(false)
  await store.previewDraft()
  expect(api.feedback.preview).not.toHaveBeenCalled()
  await store.copy()
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(title + '\n\n' + preview.post.body)
})

it('erklärt eine zu lang gewordene Vorschau und hält den ungesendeten Entwurf bearbeitbar', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.preview>>>()
  api.answer(contract.feedback.preview, () => pending.promise)
  const checking = store.previewDraft()
  expect(store.activity).toBe('previewing')
  pending.resolve({ reason: 'feedback-too-long' })
  await checking
  expect(store.preview).toBeUndefined()
  expect(store.message).toBe(m().feedback.tooLong)
  expect(store.draft).toEqual(draft)
  expect(store.locked).toBe(false)
  await store.submit('publish', preview.token)
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('liest nach unbeantworteter Wahl den Beleg und übergeht die verspätete Trefferliste', async () => {
  const { api, store } = await openFeedback(unclear)
  api.answer(contract.feedback.reconcile, () => ({ ok: true, value: { draft: unclear, review } }))
  await store.submit('check')
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.reconcile>>>()
  api.answer(contract.feedback.reconcile, () => pending.promise)
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved: { issue } }))
  const { operation, deadline } = withDeadline(() => store.decide(mine))
  deadline.abort()
  await operation
  expect(store.review).toBeUndefined()
  expect(store.issue).toEqual(issue)
  pending.resolve({ ok: true, value: { draft: unclear, review } })
  await flushPromises()
  await store.decide(mine)
  expect(api.feedback.reconcile).toHaveBeenCalledTimes(2)
  expect(store.issue).toEqual(issue)
  expect(store.review).toBeUndefined()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('erfindet nach Frist und Lesefehler keine Versandzeit und übernimmt den Beleg beim Neuladen', async () => {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.publish>>>()
  api.answer(contract.feedback.publish, () => pending.promise)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  await store.previewDraft()
  const { operation, deadline } = withDeadline(() => store.submit('publish', preview.token))
  deadline.abort()
  await operation
  expect(store.state).toEqual({ kind: 'unclear', post: preview.post })
  expect(store.draft).toEqual(draft)
  expect(store.text).toEqual(preview.post)
  expect(store.canPreview).toBe(false)
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(unclear)] }))
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved: { issue } }))
  await store.reload()
  expect(store.unread).toBeUndefined()
  expect(store.state).toEqual(unclear.status)
  expect(store.receipt).toEqual({ issue })
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})
