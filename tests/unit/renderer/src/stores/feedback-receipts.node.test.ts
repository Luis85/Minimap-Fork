/** Ein bestätigter Link, den das Profil noch nicht hat, darf beim Beenden nicht still verloren gehen. */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { m } from '@src/renderer/src/composables/use-i18n'
import { onWindowNotice } from '@src/renderer/src/frame/window-notices'
import { summaryOf } from '@src/renderer/src/frame/feedback'
import { contract } from '@src/shared/contract'
import { deferred } from '@tests/support/deferred'
import { draft, issue, openFeedback, preview, published, unclear, withDeadline } from './feedback.testutil'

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

async function pendingPost() {
  const { api, store } = await openFeedback(draft)
  const pending = deferred<Awaited<ReturnType<typeof api.feedback.publish>>>()
  api.answer(contract.feedback.publish, () => pending.promise)
  await store.previewDraft()
  const { operation, deadline } = withDeadline(() => store.submit('publish', preview.token))
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  api.feedback.read.mockClear()
  api.answer(contract.feedback.read, () => ({ value: unclear }))
  return { api, store, pending, operation, deadline }
}

it.each(['geschlossen', 'Frist abgelaufen'])(
  'warnt im Fenster ohne Inhalt vor dem Verlust eines erst spät bestätigten Links (%s)',
  async (when) => {
    const { api, store, pending, operation, deadline } = await pendingPost()
    expect(await store.close()).toBe(true)
    if (when === 'Frist abgelaufen') {
      deadline.abort()
      await operation
    }
    const show = vi.fn()
    const stop = onWindowNotice(show)
    try {
      pending.resolve(result)
      await operation
      await flushPromises()
      expect(show).toHaveBeenCalledExactlyOnceWith({ message: m().feedback.lateReceipt })
      expect(m().feedback.lateReceipt).toContain(m().feedback.heading)
      expect(m().feedback.lateReceipt).not.toContain(issue.url)
      expect(m().feedback.lateReceipt).not.toContain(draft.fields.title)
      expect(m().feedback.lateReceipt).not.toContain(preview.post.author.login)
      expect(store.registration).toBeUndefined()
      expect(store.unsaved()).toBe(false)
      expect(api.app.focusWindow).not.toHaveBeenCalled()
      expect(api.feedback.read).not.toHaveBeenCalled()
      expect(api.feedback.changed).not.toHaveBeenCalled()
      expect(api.feedback.reconcile).not.toHaveBeenCalled()
    } finally {
      stop()
    }
  }
)

it('warnt vor dem Verlust des Links auch, wenn der wieder geöffnete Dialog nur die Wiederherstellung zeigt', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  api.answer(contract.feedback.open, () => ({ registration: 2, reason: 'feedback-corrupt' }))
  await store.open()
  expect(store.recoveryReason).toBe('feedback-corrupt')
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await operation
    await flushPromises()
    expect(show).toHaveBeenCalledExactlyOnceWith({ message: m().feedback.lateReceipt })
    expect(store.recoveryReason).toBe('feedback-corrupt')
    expect(api.feedback.publish).toHaveBeenCalledOnce()
  } finally {
    stop()
  }
})

it('liest den wieder ausgewählten Versuch frisch, auch wenn der bestätigte Link inzwischen gesichert ist', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  expect(store.state).toEqual(unclear.status)
  api.answer(contract.feedback.read, () => ({ value: published }))
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await operation
    await flushPromises()
    expect(api.feedback.read).toHaveBeenLastCalledWith({ registration: 2, id: draft.id })
    expect(api.feedback.read).toHaveBeenCalledTimes(2)
    expect(store.draft).toEqual(published)
    expect(store.rows).toEqual([summaryOf(published)])
    expect(store.unsaved()).toBe(false)
    expect(show).not.toHaveBeenCalled()
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  } finally {
    stop()
  }
})

it('liest nach einer überholten Auswahl erneut und schützt den ungesicherten Link in der neuen Anmeldung', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  const old = deferred<{ value: typeof unclear }>()
  api.answer(contract.feedback.read, () => old.promise)
  const selecting = store.select(draft.id)
  const withdraw = vi.fn()
  expect(await store.leave(withdraw)).toBe(true)
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await flushPromises()
    expect(api.feedback.read).toHaveBeenCalledOnce()
    api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
    old.resolve({ value: unclear })
    await selecting
    await operation
    await flushPromises()
    expect(store.receipt).toEqual(unsaved)
    expect(store.pendingIssues).toEqual([issue])
    expect(store.unsaved()).toBe(true)
    expect(withdraw).toHaveBeenCalledOnce()
    expect(store.staying).toBe(true)
    expect(api.app.focusWindow).toHaveBeenCalledOnce()
    expect(api.feedback.changed).toHaveBeenCalledExactlyOnceWith({ registration: 2 })
    expect(await store.close()).toBe(false)
    expect(show).not.toHaveBeenCalled()
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  } finally {
    stop()
  }
})

it('übernimmt bei einer Bestätigung nach Ablauf der Frist nur den nachgelesenen Stand', async () => {
  const { api, store, pending, operation, deadline } = await pendingPost()
  deadline.abort()
  await operation
  expect(store.state).toEqual(unclear.status)
  api.answer(contract.feedback.read, () => ({ value: published }))
  pending.resolve({ ok: true, value: { draft: published } })
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledTimes(2)
  expect(store.issue).toEqual(issue)
  expect(store.activity).toBeUndefined()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('lässt die Auswahl eines späteren Versuchs mit derselben Kennung unangetastet', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  const next = { ...unclear, revision: 5 }
  api.answer(contract.feedback.read, () => ({ value: next }))
  expect(await store.select(draft.id)).toBe(true)
  pending.resolve({ ok: true, value: { draft: published } })
  await operation
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledOnce()
  expect(store.draft).toEqual(next)
  expect(store.issue).toBeUndefined()
  expect(store.unsaved()).toBe(false)
})

it.each(['während des Nachlesens', 'nach Lesefehler'])('übernimmt die Bestätigung %s nach der Frist', async (when) => {
  const { api, store, pending, operation, deadline } = await pendingPost()
  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  deadline.abort()
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledOnce()
  if (when === 'nach Lesefehler') {
    reading.resolve({ reason: 'feedback-storage' })
    await operation
    expect(store.unread).toEqual(preview.post)
  }
  api.answer(contract.feedback.read, () => ({ value: published }))
  pending.resolve({ ok: true, value: { draft: published } })
  await flushPromises()
  if (when === 'während des Nachlesens') reading.resolve({ value: unclear })
  await operation
  await flushPromises()
  expect(store.issue).toEqual(issue)
  expect(store.draft).toEqual(published)
  expect(store.unread).toBeUndefined()
  expect(api.feedback.read).toHaveBeenCalledTimes(2)
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
})

it('zeigt den zurückgestellten Entwurf und die späte Ablehnung beim wieder ausgewählten Versuch', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  const restored = { ...draft, revision: 3 }
  api.answer(contract.feedback.read, () => ({ value: restored }))
  pending.resolve({ reason: 'rate-limit' })
  await operation
  await flushPromises()
  expect(store.draft).toEqual(restored)
  expect(store.reason).toBe('rate-limit')
  expect(store.canPreview).toBe(true)
  expect(store.preview).toBeUndefined()
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it('schützt den Beleg auch neben einer fremden Eingabe und ändert weder Text noch Fehler', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))
  store.update({ title: 'Neues Thema' })
  await flushPromises()
  expect(store.dirty).toBe(true)
  api.answer(contract.feedback.read, () => ({ value: unclear, unsaved }))
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await operation
    await flushPromises()
    expect(store.pendingIssues).toEqual([issue])
    expect(store.issue).toBeUndefined()
    expect(store.draft).toBeUndefined()
    expect(store.fields.title).toBe('Neues Thema')
    expect(store.dirty).toBe(true)
    expect(store.failure).toBe('feedback-storage')
    expect(show).not.toHaveBeenCalled()
    expect(await store.close()).toBe(false)
    expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 2, id: draft.id })
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  } finally {
    stop()
  }
})

it('warnt nach bestätigtem Entfernen nicht mehr vor dem Verlust des alten Links', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  expect(await store.select(draft.id)).toBe(true)
  api.answer(contract.feedback.read, () => ({ reason: 'feedback-missing' }))
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await operation
    await flushPromises()
    expect(store.removed).toBe(true)
    expect(store.unsaved()).toBe(false)
    expect(show).not.toHaveBeenCalled()
  } finally {
    stop()
  }
})

it.each(['Suche', 'Lesefehler'])('schützt den Beleg sofort neben einer anderen Rückmeldung (%s)', async (mode) => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  const other = { ...unclear, id: '84afb875-96f9-4add-ac08-91eab831e4cb' }
  api.answer(contract.feedback.read, () => ({ value: other }))
  expect(await store.select(other.id)).toBe(true)
  const search = deferred<Awaited<ReturnType<typeof api.feedback.reconcile>>>()
  api.answer(contract.feedback.reconcile, () => search.promise)
  const started = mode === 'Suche' ? store.submit('check') : undefined
  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  const show = vi.fn()
  const stop = onWindowNotice(show)
  try {
    pending.resolve(result)
    await operation
    await flushPromises()
    expect(store.pendingIssues).toEqual([issue])
    expect(await store.leave(vi.fn())).toBe(false)
    expect(store.draft).toEqual(other)
    expect(store.issue).toBeUndefined()
    if (started) expect(store.activity).toBe('checking')
    reading.resolve(mode === 'Suche' ? { value: unclear, unsaved } : { reason: 'feedback-storage' })
    await flushPromises()
    expect(store.pendingIssues).toEqual([issue])
    expect(store.draft).toEqual(other)
    expect(store.unsaved()).toBe(true)
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(show).not.toHaveBeenCalled()
  } finally {
    reading.resolve({ reason: 'feedback-storage' })
    search.resolve({ ok: true, value: { draft: other } })
    await started
    await flushPromises()
    stop()
  }
  expect(await store.close()).toBe(false)
  expect(store.pendingIssues).toEqual([issue])
})

it('ersetzt auch den vorläufigen Beleg einer laufenden Auswahl, wenn der Link inzwischen gespeichert ist', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  await store.open()
  const old = deferred<{ value: typeof unclear }>()
  api.answer(contract.feedback.read, () => old.promise)
  const selecting = store.select(draft.id)
  pending.resolve(result)
  await flushPromises()
  expect(store.pendingIssues).toEqual([issue])
  api.answer(contract.feedback.read, () => ({ value: published }))
  old.resolve({ value: unclear })
  await selecting
  await operation
  await flushPromises()
  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.unsaved()).toBe(false)
  expect(store.state).toEqual(published.status)
  expect(store.receipt).toBeUndefined()
  expect(store.issue).toEqual(issue)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})

it.each(['bestätigt', 'abgelehnt'])(
  'aktualisiert den noch nicht gewählten Versuch auch in der neuen Liste (%s)',
  async (action) => {
    const { api, store, pending, operation } = await pendingPost()
    expect(await store.close()).toBe(true)
    api.answer(contract.feedback.open, () => ({
      value: { registration: 2, version: '1.2.3', drafts: [summaryOf(unclear)] }
    }))
    await store.open()
    expect(store.rows).toEqual([summaryOf(unclear)])
    expect(store.draft).toBeUndefined()
    const next = action === 'bestätigt' ? published : { ...draft, revision: 3 }
    api.answer(contract.feedback.read, () => ({ value: next }))
    if (action === 'bestätigt') pending.resolve({ ok: true, value: { draft: published } })
    else pending.resolve({ reason: 'rate-limit' })
    await operation
    await flushPromises()
    expect(store.rows).toEqual([summaryOf(next)])
    expect(store.draft).toBeUndefined()
    expect(store.fields.title).toBe('')
    expect(store.reason).toBeUndefined()
    expect(store.issue).toBeUndefined()
    expect(store.unsaved()).toBe(false)
    expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 2, id: draft.id })
    expect(api.feedback.publish).toHaveBeenCalledOnce()
    expect(api.feedback.reconcile).not.toHaveBeenCalled()
  }
)

it('schützt den Beleg nach der Anmeldung auch bei einem Lesefehler', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  const opening = deferred<Awaited<ReturnType<typeof api.feedback.open>>>()
  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.open, () => opening.promise)
  api.answer(contract.feedback.read, () => reading.promise)
  const opened = store.open()
  expect(store.activity).toBe('loading')
  expect(store.rows).toEqual([])

  pending.resolve(result)
  await operation
  await flushPromises()
  expect(store.pendingIssues).toEqual([])
  expect(api.feedback.read).not.toHaveBeenCalled()

  opening.resolve({ value: { registration: 2, version: '1.2.3', drafts: [summaryOf(unclear)] } })
  await opened
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 2, id: draft.id })
  expect(api.feedback.changed).toHaveBeenCalledExactlyOnceWith({ registration: 2 })
  expect(store.pendingIssues).toEqual([issue])

  reading.resolve({ reason: 'feedback-storage' })
  await flushPromises()
  expect(store.pendingIssues).toEqual([issue])
  expect(await store.close()).toBe(false)
  expect(await store.leave(vi.fn())).toBe(false)
})

it('behält nach dem Aktualisieren den veröffentlichten Stand trotz älterer Leseantwort', async () => {
  const { api, store, pending, operation } = await pendingPost()
  expect(await store.close()).toBe(true)
  api.answer(contract.feedback.open, () => ({
    value: { registration: 2, version: '1.2.3', drafts: [summaryOf(unclear)] }
  }))
  const reading = deferred<Awaited<ReturnType<typeof api.feedback.read>>>()
  api.answer(contract.feedback.read, () => reading.promise)
  await store.open()
  expect(store.rows).toEqual([summaryOf(unclear)])
  expect(store.draft).toBeUndefined()

  pending.resolve(result)
  await operation
  await flushPromises()
  expect(api.feedback.read).toHaveBeenCalledExactlyOnceWith({ registration: 2, id: draft.id })
  expect(store.pendingIssues).toEqual([issue])

  api.answer(contract.feedback.list, () => ({ value: [summaryOf(published)] }))
  await store.reload()
  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.pendingIssues).toEqual([])
  reading.resolve({ value: unclear, unsaved })
  await flushPromises()
  expect(store.rows).toEqual([summaryOf(published)])
  expect(store.pendingIssues).toEqual([])
  expect(store.draft).toBeUndefined()
  expect(await store.close()).toBe(true)
  expect(api.feedback.publish).toHaveBeenCalledOnce()
  expect(api.feedback.reconcile).not.toHaveBeenCalled()
})
