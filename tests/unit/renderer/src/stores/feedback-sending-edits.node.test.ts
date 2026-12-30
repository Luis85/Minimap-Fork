/** Schützt Eingabe, Vorschau und Auswahl vor einem Versand aus einem anderen Fenster (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, review, unclear } from './feedback.testutil'

const registration = 1
const copyId = '7d9bec7c-3600-493d-97fe-517e46daeb3b'
type Dialog = Awaited<ReturnType<typeof openFeedback>>
type ReadReply = Awaited<ReturnType<Dialog['api']['feedback']['read']>>
type SaveReply = Awaited<ReturnType<Dialog['api']['feedback']['save']>>

function reportSending({ api }: Dialog, revision: number, sending: boolean) {
  api.emit('feedback.sending', { registration, id: draft.id, revision, sending })
}

function expectNoRemoteAction({ api }: Dialog) {
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
}

it('bewahrt eine abgewiesene Eingabe trotz Versandbeginn und Empfang als unabhängige Kopie', async () => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  const fields = { ...draft.fields, title: 'Eingabe im zweiten Fenster', description: 'Nur hier eingegebener Text' }
  const saving = deferred<SaveReply>()
  api.answer(contract.feedback.save, () => saving.promise)
  store.update(fields)
  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration,
    sequence: 1,
    edit: { ref: refOf(draft), fields }
  })

  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  api.answer(contract.feedback.list, () => ({ value: [{ ...summaryOf(unclear), sending: true }] }))
  reportSending(dialog, unclear.revision, true)
  await flushPromises()
  expect(store.fields).toEqual(fields)

  api.answer(contract.feedback.read, () => ({ value: published }))
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published)] }))
  reportSending(dialog, unclear.revision, false)
  await flushPromises()
  saving.resolve({ reason: 'feedback-changed' })
  await flushPromises()

  expect(store.fields).toEqual(fields)
  expect(store.reason).toBe('feedback-changed')
  expect(store.unsaved()).toBe(true)
  expect(store.canPreview).toBe(false)
  expect(await store.close()).toBe(false)
  expect(api.feedback.close).not.toHaveBeenCalled()
  expect(await store.copy()).toBe(true)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(fields.description))
  expect(api.feedback.save).toHaveBeenCalledOnce()

  const copy = { ...draft, id: copyId, fields }
  api.answer(contract.feedback.save, () => ({ value: copy }))
  store.retry(true)
  await flushPromises()

  expect(api.feedback.save).toHaveBeenLastCalledWith({ registration, sequence: 2, edit: { fields } })
  expect(store.draft).toEqual(copy)
  expect(store.fields).toEqual(fields)
  expect(store.unsaved()).toBe(false)
  expect(store.canPreview).toBe(true)
  expectNoRemoteAction(dialog)
})

it.each(['läuft noch', 'bereits bestätigt'] as const)(
  'liest nach verspäteter Speicherbestätigung den Versand derselben Fassung nach (%s)',
  async (state) => {
    const dialog = await openFeedback(draft)
    const { api, store } = dialog
    const fields = { ...draft.fields, description: 'Gesicherte Fassung aus diesem Fenster' }
    const post = { ...preview.post, body: '## Problem\n\n' + fields.description }
    const saved = { ...draft, revision: 2, fields }
    const active = {
      ...draft,
      revision: 3,
      fields,
      status: { kind: 'unclear', post, attemptedAt: 1_800_000_000_000 }
    } as const
    const done = { ...published, revision: 4, fields, status: { kind: 'published', post, issue } } as const
    const saving = deferred<SaveReply>()
    api.feedback.read.mockClear()
    api.answer(contract.feedback.save, () => saving.promise)
    store.update({ description: fields.description })
    expect(store.saving).toBe(true)

    api.answer(contract.feedback.read, () => ({ value: active, sending: true }))
    api.answer(contract.feedback.list, () => ({ value: [{ ...summaryOf(active), sending: true }] }))
    reportSending(dialog, active.revision, true)
    await flushPromises()
    if (state === 'bereits bestätigt') {
      api.answer(contract.feedback.read, () => ({ value: done }))
      api.answer(contract.feedback.list, () => ({ value: [summaryOf(done)] }))
      reportSending(dialog, active.revision, false)
      await flushPromises()
    }
    saving.resolve({ value: saved })
    await flushPromises()

    const expected = state === 'läuft noch' ? active : done
    expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: saved.id })
    expect(store.draft).toEqual(expected)
    expect(store.fields).toEqual(fields)
    expect(store.issue).toEqual(state === 'läuft noch' ? undefined : issue)
    expect(store.canPreview).toBe(false)
    expect(store.unsaved()).toBe(false)
    if (state === 'läuft noch') await store.submit('check')
    expectNoRemoteAction(dialog)
  }
)

it('entwertet die alte Vorschau und bewahrt ihren Text bei einem Lesefehler für eine Kopie', async () => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  const fields = { ...draft.fields, title: 'Neuere Fassung aus dem anderen Fenster' }
  const post = { ...preview.post, title: fields.title }
  const ownCopy = { ...draft, id: copyId }
  const foreign = { ...published, revision: 4, fields, status: { kind: 'published', post, issue } } as const
  await store.previewDraft()
  expect(store.preview).toEqual(preview)

  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-storage' }))
  reportSending(dialog, 3, true)
  reportSending(dialog, 3, false)
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: draft.id })
  expect(store.fields).toEqual(draft.fields)
  expect(store.preview).toBeUndefined()
  expect(store.canPreview).toBe(false)
  expect(await store.close()).toBe(false)
  await store.submit('publish', preview.token)
  expectNoRemoteAction(dialog)

  api.answer(contract.feedback.read, () => ({ value: foreign }))
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(foreign)] }))
  await store.reload()
  expect(store.fields).toEqual(draft.fields)
  expect(store.reason).toBe('feedback-changed')
  expect(await store.copy()).toBe(true)
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(draft.fields.title))

  api.answer(contract.feedback.save, () => ({ value: ownCopy }))
  store.retry(true)
  await flushPromises()
  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({
    registration,
    sequence: 1,
    edit: { fields: draft.fields }
  })
  expect(store.draft).toEqual(ownCopy)
  await store.submit('publish', preview.token)
  expectNoRemoteAction(dialog)
})

it('lässt Auswahl und neue Eingabe für eine andere Kennung beim Empfang unangetastet', async () => {
  const dialog = await openFeedback(draft)
  const { api, store } = dialog
  const other = { ...draft, id: '84afb875-96f9-4add-ac08-91eab831e4cb' }
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(draft), summaryOf(other)] }))
  await store.reload()
  api.answer(contract.feedback.read, () => ({ value: unclear, sending: true }))
  reportSending(dialog, unclear.revision, true)
  await flushPromises()

  const selected = deferred<ReadReply>()
  const receipt = deferred<ReadReply>()
  api.answer(contract.feedback.read, ({ id }) => (id === other.id ? selected.promise : receipt.promise))
  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published), summaryOf(other)] }))
  const selecting = store.select(other.id)
  expect(api.feedback.read).toHaveBeenCalledWith({ registration, id: other.id })
  reportSending(dialog, unclear.revision, false)
  await flushPromises()
  selected.resolve({ value: other })
  expect(await selecting).toBe(true)

  const description = 'Eingabe zum zweiten Entwurf'
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))
  store.update({ description })
  await flushPromises()
  receipt.resolve({ value: published })
  await flushPromises()

  expect(store.draft).toEqual(other)
  expect(store.fields).toEqual({ ...other.fields, description })
  expect(store.reason).toBe('feedback-storage')
  expect(store.unsaved()).toBe(true)
  expect(store.issue).toBeUndefined()
  expectNoRemoteAction(dialog)
})

const otherDraft = {
  ...draft,
  id: '90f972d6-cdf4-4d7b-bdfd-a5e6f8559a86',
  fields: { ...draft.fields, title: 'Rückmeldung zu einer anderen Ansicht', description: 'Die Vorschau lädt langsam.' }
}
const otherPreview = {
  ...preview,
  post: { ...preview.post, title: otherDraft.fields.title, body: '## Problem\n\n' + otherDraft.fields.description }
}
const otherAttempt = {
  ...otherDraft,
  revision: unclear.revision,
  status: { kind: 'unclear', post: otherPreview.post, attemptedAt: 1_800_000_000_000 }
} satisfies FeedbackDraft

async function openBesideSend(selection: FeedbackDraft) {
  const dialog = await openFeedback(selection)
  const { api, store } = dialog
  const sending = { ...summaryOf(unclear), sending: true } as const
  api.answer(contract.feedback.list, () => ({ value: [sending, summaryOf(selection)] }))
  await store.reload()
  expect(store.rows).toContainEqual(sending)
  expect(store.draft).toEqual(selection)
  api.feedback.read.mockClear()
  return dialog
}

function foreignRow({ store }: Dialog) {
  return store.rows.find(({ id }) => id === draft.id)
}

it.each([
  { name: 'Veröffentlichung', reply: { value: published }, row: published },
  { name: 'Speicherfehler beim Nachlesen', reply: { reason: 'feedback-storage' } as const, row: unclear }
])('liest das fremde Versandende während einer laufenden Suche nach ($name)', async ({ reply, row }) => {
  const dialog = await openBesideSend(otherAttempt)
  const { api, store } = dialog
  const otherReview = { ...review, candidates: [] }
  const result = { ok: true, value: { draft: otherAttempt, review: otherReview } } as const
  const pending = deferred<typeof result>()
  api.answer(contract.feedback.reconcile, () => pending.promise)
  const checking = store.submit('check')
  expect(store.activity).toBe('checking')
  expect(api.feedback.reconcile).toHaveBeenCalledExactlyOnceWith(refOf(otherAttempt))

  api.answer(contract.feedback.read, () => reply)
  reportSending(dialog, unclear.revision, false)
  await flushPromises()

  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration, id: draft.id })
  expect(foreignRow(dialog)).toEqual(summaryOf(row))
  expect(store.activity).toBe('checking')
  expect(store.draft).toEqual(otherAttempt)
  expect(store.fields).toEqual(otherAttempt.fields)
  expect(store.issue).toBeUndefined()
  expect(store.reason).toBeUndefined()

  pending.resolve(result)
  await checking
  await flushPromises()
  expect(store.activity).toBeUndefined()
  expect(store.draft).toEqual(otherAttempt)
  expect(store.review).toEqual(otherReview)
  expect(foreignRow(dialog)).toEqual(summaryOf(row))
  expect(api.feedback.read).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).toHaveBeenCalledOnce()
  expect(api.feedback.publish).not.toHaveBeenCalled()
})

it('zeigt den fremden Beleg, während die Vorschau zur gewählten Rückmeldung noch lädt', async () => {
  const dialog = await openBesideSend(otherDraft)
  const { api, store } = dialog
  const result = { ok: true, value: otherPreview } as const
  const pending = deferred<typeof result>()
  api.answer(contract.feedback.preview, () => pending.promise)
  const previewing = store.previewDraft()
  expect(store.activity).toBe('previewing')
  expect(api.feedback.preview).toHaveBeenCalledExactlyOnceWith(refOf(otherDraft))

  api.answer(contract.feedback.read, () => ({ value: published }))
  reportSending(dialog, unclear.revision, false)
  await flushPromises()

  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration, id: draft.id })
  expect(foreignRow(dialog)).toEqual(summaryOf(published))
  expect(store.activity).toBe('previewing')
  expect(store.draft).toEqual(otherDraft)
  expect(store.fields).toEqual(otherDraft.fields)
  expect(store.preview).toBeUndefined()
  expect(store.issue).toBeUndefined()

  pending.resolve(result)
  await previewing
  await flushPromises()
  expect(store.activity).toBeUndefined()
  expect(store.draft).toEqual(otherDraft)
  expect(store.preview).toEqual(otherPreview)
  expect(foreignRow(dialog)).toEqual(summaryOf(published))
  expect(api.feedback.read).toHaveBeenCalledOnce()
  expect(api.feedback.preview).toHaveBeenCalledOnce()
  expectNoRemoteAction(dialog)
})

it.each(['fehlt', 'später', 'zuerst'] as const)(
  'zeigt den fremden Beleg beim eigenen Versand (Startmeldung %s)',
  async (when) => {
    const dialog = await openBesideSend(otherDraft)
    const { api, store } = dialog
    const ownIssue = { number: 43, url: 'https://github.com/MichaelKayos/Minimap/issues/43' }
    const done = {
      ...otherDraft,
      revision: published.revision,
      status: { kind: 'published', post: otherPreview.post, issue: ownIssue }
    } as const
    const result = { ok: true, value: { draft: done } } as const
    const pending = deferred<typeof result>()
    api.answer(contract.feedback.preview, () => ({ ok: true, value: otherPreview }))
    api.answer(contract.feedback.publish, () => pending.promise)
    await store.previewDraft()
    const publishing = store.submit('publish', otherPreview.token)
    expect(store.activity).toBe('publishing')
    expect(api.feedback.publish).toHaveBeenCalledExactlyOnceWith({ ...refOf(otherDraft), token: otherPreview.token })

    const own = { registration, ...refOf(otherAttempt) }
    api.answer(contract.feedback.read, () => ({ value: published }))
    if (when === 'zuerst') api.emit('feedback.sending', { ...own, sending: true })
    reportSending(dialog, unclear.revision, false)
    await flushPromises()

    expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration, id: draft.id })
    expect(foreignRow(dialog)).toEqual(summaryOf(published))
    expect(store.activity).toBe('publishing')
    expect(store.draft).toEqual(otherDraft)
    expect(store.preview).toEqual(otherPreview)
    expect(store.issue).toBeUndefined()

    if (when === 'später') api.emit('feedback.sending', { ...own, sending: true })
    if (when !== 'fehlt') api.emit('feedback.sending', { ...own, sending: false })
    pending.resolve(result)
    await publishing
    await flushPromises()
    expect(store.activity).toBeUndefined()
    expect(store.draft).toEqual(done)
    expect(store.issue).toEqual(ownIssue)
    expect(foreignRow(dialog)).toEqual(summaryOf(published))
    expect(api.feedback.read).toHaveBeenCalledOnce()
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)
