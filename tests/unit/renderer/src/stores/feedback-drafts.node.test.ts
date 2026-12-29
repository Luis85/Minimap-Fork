/** Sofortiges Sichern und Schutz unbestätigter Eingaben im Feedback-Dialog (release/08). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createLocalFeedback } from '@src/renderer/src/stores/feedback-drafts'
import { contract } from '@src/shared/contract'
import { FEEDBACK_LIMITS } from '@src/shared/contract/feedback'
import { refOf, type FeedbackDraft } from '@src/shared/feedback'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi } from '@tests/unit/fake-api'
import { draft, openFeedback, preview } from './feedback.testutil'

function writing() {
  const api = useFakeApi(createFakeApi())
  const local = createLocalFeedback()
  local.begin({ registration: 7, drafts: [], version: '1.2.3' })
  const pending = [deferred<void>(), deferred<void>(), deferred<void>()] as const
  api.answer(contract.feedback.save, async ({ sequence, edit }) => {
    await pending[sequence - 1]!.promise
    return { value: { ...draft, revision: sequence, fields: edit.fields } }
  })
  return { local, api, pending }
}

async function afterFirstSaveDeadline(beforeDeadline: 'A' | 'AB' = 'AB') {
  const { store, api } = await openFeedback()
  type SaveReply = Awaited<ReturnType<typeof api.feedback.save>>
  const pendingSave = () => ({ ...deferred<SaveReply>(), deadline: new AbortController() })
  const pending = [pendingSave(), pendingSave(), pendingSave()] as const
  api.answer(contract.feedback.save, ({ sequence }) => pending[sequence - 1]!.promise)

  function write(title: string, deadline: AbortController) {
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal)
    try {
      store.update({ title })
    } finally {
      timeout.mockRestore()
    }
  }

  write('A', pending[0].deadline)
  if (beforeDeadline === 'AB') write('AB', pending[1].deadline)
  pending[0].deadline.abort()
  await flushPromises()
  return { store, api, pending, write }
}

it('schickt A, B und C vor der ersten Antwort und ordnet die Bestätigungen C, B, A demselben Entwurf zu', async () => {
  const {
    local,
    api,
    pending: [a, b, c]
  } = writing()
  const first = { ...local.fields.value, title: 'A' }
  const second = { ...first, description: 'B' }
  const last = { ...second, steps: 'C' }
  local.update({ title: 'A' })
  local.update({ description: 'B' })
  local.update({ steps: 'C' })
  expect(api.feedback.save.mock.calls).toEqual([
    [{ registration: 7, sequence: 1, edit: { fields: first } }],
    [{ registration: 7, sequence: 2, edit: { fields: second, ref: { after: 1 } } }],
    [{ registration: 7, sequence: 3, edit: { fields: last, ref: { after: 2 } } }]
  ])
  c.resolve()
  b.resolve()
  await flushPromises()
  expect(local.unsaved()).toBe(true)
  expect(local.fields.value).toEqual(last)
  a.resolve()
  expect(await local.settled()).toBe(true)
  expect(local.fields.value).toEqual(last)
  expect(local.draft.value).toEqual({ ...draft, fields: last, revision: 3 })
  expect(local.rows.value).toEqual([
    { id: draft.id, title: 'A', revision: 3, state: 'draft', updatedAt: draft.updatedAt }
  ])
})

it('widerruft das Verlassen bei einer Eingabe während der Sicherung und nach einer späteren Zustimmung', async () => {
  const {
    local,
    pending: [a, b, c]
  } = writing()
  const withdraw = vi.fn()
  local.update({ title: 'A' })
  const leaving = local.leave(withdraw)
  local.update({ title: 'B' })
  expect(withdraw).toHaveBeenCalledOnce()
  a.resolve()
  expect(await leaving).toBe(false)
  expect(local.saving.value).toBe(true)
  expect(local.fields.value.title).toBe('B')
  b.resolve()
  const revoke = vi.fn()
  expect(await local.leave(revoke)).toBe(true)
  local.update({ title: 'C' })
  expect(revoke).toHaveBeenCalledOnce()
  c.resolve()
  expect(await local.settled()).toBe(true)
})

it('ignoriert die alte Sicherung auch bei gleicher Folgenummer nach erneutem Öffnen', async () => {
  const {
    local,
    api,
    pending: [old]
  } = writing()
  local.update({ title: 'Alt' })
  const before = local.settled()
  local.reset()
  local.begin({ registration: 8, drafts: [], version: '2' })
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))
  local.update({ title: 'Jetzt' })
  expect(await local.settled()).toBe(false)
  old.resolve()
  expect(await before).toBe(false)
  expect(local.draft.value).toBeUndefined()
  expect(local.rows.value).toEqual([])
  expect(local.fields.value.title).toBe('Jetzt')
  expect(local.failure.value).toBe('feedback-storage')
  expect(local.unsaved()).toBe(true)
})

it.each([
  { title: '', description: '' },
  { title: 'Idee', description: ' ' },
  { title: ' ', description: 'Beispiel' }
])('sichert auch unvollständiges Feedback %o nur lokal', async (input) => {
  const { store, api } = await openFeedback()
  api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...draft, fields: edit.fields } }))
  store.update(input)
  await flushPromises()
  expect(store.draft?.fields).toMatchObject(input)
  expect(store.unsaved()).toBe(false)
  expect(store.ready).toBe(false)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(await store.close()).toBe(true)
})

it('wartet beim Schließen, schützt den Text bei Schreibfehler und sichert ihn auf Wunsch erneut', async () => {
  const { store, api } = await openFeedback(draft)
  const pending = deferred<{ reason: 'feedback-storage' }>()
  api.answer(contract.feedback.save, () => pending.promise)
  store.update({ title: 'Neu' })
  const closing = store.close()
  await flushPromises()
  expect(api.feedback.close).not.toHaveBeenCalled()
  pending.resolve({ reason: 'feedback-storage' })
  expect(await closing).toBe(false)
  expect(store.unsaved()).toBe(true)
  expect(store.reason).toBe('feedback-storage')
  expect(await store.leave(vi.fn())).toBe(false)
  expect(await store.select()).toBe(false)
  expect(await store.remove()).toBe(false)
  await store.previewDraft()
  await store.submit('publish', preview.token)
  expect(api.feedback.preview).not.toHaveBeenCalled()
  expect(api.feedback.publish).not.toHaveBeenCalled()
  expect(api.feedback.remove).not.toHaveBeenCalled()
  expect(api.feedback.close).not.toHaveBeenCalled()
  const fields = { ...draft.fields, title: 'Neu' }
  api.answer(contract.feedback.save, () => ({ value: { ...draft, fields, revision: 2 } }))
  store.retry()
  expect(api.feedback.save).toHaveBeenLastCalledWith({
    registration: 1,
    sequence: 2,
    edit: { ref: refOf(draft), fields }
  })
  expect(await store.leave(vi.fn())).toBe(true)
  expect(store.canPreview).toBe(true)
  expect(store.reason).toBeUndefined()
  expect(await store.close()).toBe(true)
  expect(api.feedback.close).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
})

it('erhält bei Konflikt den eigenen Text und legt nur auf Wunsch einen unabhängigen Entwurf an', async () => {
  const { store, api } = await openFeedback(draft)
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-changed' }))
  store.update({ title: 'Eigener Text' })
  await flushPromises()
  expect(store.reason).toBe('feedback-changed')
  expect(store.fields.title).toBe('Eigener Text')
  const copy: FeedbackDraft = {
    ...draft,
    id: '320be165-1157-45de-9ce5-f5b62a4d607d',
    updatedAt: 456,
    fields: store.fields
  }
  api.answer(contract.feedback.save, () => ({ value: copy }))
  store.retry(true)
  await flushPromises()
  expect(api.feedback.save).toHaveBeenLastCalledWith({ registration: 1, sequence: 2, edit: { fields: copy.fields } })
  expect(store.rows.map((row) => row.id)).toEqual([copy.id, draft.id])
  expect(store.draft).toEqual(copy)
  expect(store.unsaved()).toBe(false)
})

it('dupliziert nach ausgebliebener Bestätigung auch bei weiterer Eingabe keinen Entwurf automatisch', async () => {
  const { store, api } = await openFeedback()
  api.answer(contract.feedback.save, () => {
    throw new Error('Verbindung getrennt')
  })
  store.update({ title: 'A' })
  await flushPromises()
  expect(store.reason).toBe('unconfirmed')
  store.update({ title: 'AB' })
  store.retry()
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(store.fields.title).toBe('AB')
  expect(await store.close()).toBe(false)
  expect(await store.close(true)).toBe(true)
})

it.each(['AB', 'ABC'] as const)(
  'schickt nach abgelaufener erster Sicherung ABC sofort als Folge von AB (%s antwortet zuerst)',
  async (firstReply) => {
    const {
      store,
      api,
      pending: [a, b, c],
      write
    } = await afterFirstSaveDeadline()
    const ab = { ...draft, revision: 2, fields: { ...store.fields, title: 'AB' } }
    const abc = { ...ab, revision: 3, fields: { ...ab.fields, title: 'ABC' } }
    expect(api.feedback.save).toHaveBeenCalledTimes(2)
    expect(api.feedback.save).toHaveBeenLastCalledWith({
      registration: 1,
      sequence: 2,
      edit: { ref: { after: 1 }, fields: ab.fields }
    })
    expect(store.saving).toBe(true)
    write('ABC', c.deadline)
    expect(api.feedback.save).toHaveBeenCalledTimes(3)
    expect(api.feedback.save).toHaveBeenLastCalledWith({
      registration: 1,
      sequence: 3,
      edit: { ref: { after: 2 }, fields: abc.fields }
    })

    const replies = { AB: () => b.resolve({ value: ab }), ABC: () => c.resolve({ value: abc }) }
    replies[firstReply]()
    await flushPromises()
    expect(store.fields).toEqual(abc.fields)
    expect(store.unsaved()).toBe(true)
    replies[firstReply === 'AB' ? 'ABC' : 'AB']()
    expect(await store.leave(vi.fn())).toBe(true)

    a.resolve({ value: { ...ab, revision: 1, fields: { ...ab.fields, title: 'A' } } })
    await flushPromises()
    expect(store.fields).toEqual(abc.fields)
    expect(store.draft).toEqual(abc)
    expect(store.rows).toEqual([{ ...refOf(abc), title: 'ABC', updatedAt: abc.updatedAt, state: 'draft' }])
    expect(store.unsaved()).toBe(false)
    expect(store.reason).toBeUndefined()
    expect(api.feedback.save).toHaveBeenCalledTimes(3)
  }
)

it.each(['Antwortverlust', 'Konflikt'] as const)(
  'bestätigt nach abgelaufener erster Sicherung ohne erfolgreiche Folge keinen Entwurf (%s)',
  async (outcome) => {
    const {
      store,
      api,
      pending: [, b, c],
      write
    } = await afterFirstSaveDeadline()
    write('ABC', c.deadline)
    expect(api.feedback.save).toHaveBeenCalledTimes(3)
    expect(api.feedback.save).toHaveBeenLastCalledWith({
      registration: 1,
      sequence: 3,
      edit: { ref: { after: 2 }, fields: store.fields }
    })
    if (outcome === 'Antwortverlust') {
      c.deadline.abort()
      b.deadline.abort()
    } else {
      c.resolve({ reason: 'feedback-changed' })
      b.resolve({ reason: 'feedback-changed' })
    }
    expect(await store.leave(vi.fn())).toBe(false)
    expect(store.fields.title).toBe('ABC')
    expect(store.draft).toBeUndefined()
    expect(store.rows).toEqual([])

    store.update({ title: 'ABCD' })
    expect(api.feedback.save).toHaveBeenCalledTimes(3)
    expect(store.fields.title).toBe('ABCD')
    expect(store.unsaved()).toBe(true)
    expect(await store.close()).toBe(false)
    expect(api.feedback.close).not.toHaveBeenCalled()
  }
)

it('legt nach abgelaufener erster Sicherung ohne offenen Folgeauftrag keinen zweiten Entwurf an', async () => {
  const {
    store,
    api,
    pending: [a]
  } = await afterFirstSaveDeadline('A')
  expect(store.saving).toBe(false)
  expect(store.reason).toBe('unconfirmed')
  store.update({ title: 'AB' })

  a.resolve({ value: { ...draft, fields: { ...store.fields, title: 'A' } } })
  await flushPromises()
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(store.fields.title).toBe('AB')
  expect(store.draft).toBeUndefined()
  expect(store.rows).toEqual([])
  expect(store.unsaved()).toBe(true)
  expect(await store.close()).toBe(false)
  expect(api.feedback.close).not.toHaveBeenCalled()
})

it('widerruft die stille Prüfung auch bei einem erst im Fenster erkannten Konflikt', () => {
  const { local, api } = writing()
  local.select(draft)
  local.conflict('feedback-missing')
  expect(local.unsaved()).toBe(true)
  expect(api.feedback.changed).toHaveBeenCalledExactlyOnceWith({ registration: 7 })
  expect(api.feedback.save).not.toHaveBeenCalled()
})

it.each(['title', 'description', 'steps'] as const)(
  'bewahrt zu lange Eingaben in %s vollständig bis zur Kopie und Kürzung',
  async (field) => {
    const { store, api } = await openFeedback(draft)
    const limit = 'ü'.repeat(FEEDBACK_LIMITS[field])
    const long = limit + '!'
    store.update({ [field]: long })
    expect(store.fields[field]).toBe(long)
    expect(store.reason).toBe('over-limit')
    expect(store.canPreview).toBe(false)
    expect(api.feedback.changed).toHaveBeenCalledExactlyOnceWith({ registration: 1 })
    expect(await store.close()).toBe(false)
    expect(api.feedback.save).not.toHaveBeenCalled()
    await store.copy()
    expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(long))
    expect(store.copied).toBe(true)
    api.answer(contract.feedback.save, ({ edit }) => ({ value: { ...draft, revision: 2, fields: edit.fields } }))
    store.update({ [field]: limit })
    await flushPromises()
    expect(store.draft?.fields[field]).toBe(limit)
    expect(store.unsaved()).toBe(false)
    expect(store.copied).toBeUndefined()
  }
)

it('beginnt nach überlangem Titel und Fristablauf der ersten Sicherung beim Kürzen keinen zweiten Entwurf', async () => {
  const { store, api } = await openFeedback()
  const pending = deferred<{ value: FeedbackDraft }>()
  api.answer(contract.feedback.save, () => pending.promise)
  const deadline = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal)
  try {
    store.update({ title: 'A' })
  } finally {
    timeout.mockRestore()
  }
  store.update({ title: 'B'.repeat(FEEDBACK_LIMITS.title + 1) })
  expect(store.reason).toBe('over-limit')
  deadline.abort()
  await flushPromises()
  expect(store.saving).toBe(false)
  store.update({ title: 'C' })
  expect(api.feedback.save).toHaveBeenCalledOnce()
  expect(store.reason).toBe('unconfirmed')
  expect(store.fields.title).toBe('C')
  expect(store.unsaved()).toBe(true)
})

it('behält nach gescheiterter neuer Kopie beim nächsten Tippen den alten Entwurf unangetastet', async () => {
  const { store, api } = await openFeedback(draft)
  api.answer(contract.feedback.save, () => ({ reason: 'feedback-storage' }))
  store.update({ title: 'B' })
  await flushPromises()
  expect(store.reason).toBe('feedback-storage')
  store.retry(true)
  await flushPromises()
  expect(store.reason).toBe('feedback-storage')
  expect(api.feedback.save).toHaveBeenCalledTimes(2)
  const fields = { ...draft.fields, title: 'C' }
  const id = '7d9bec7c-3600-493d-97fe-517e46daeb3b'
  api.answer(contract.feedback.save, () => ({ value: { ...draft, id, fields } }))
  store.update({ title: 'C' })
  await flushPromises()
  expect(api.feedback.save).toHaveBeenLastCalledWith({ registration: 1, sequence: 3, edit: { fields } })
  expect(store.draft?.id).toBe(id)
  expect(store.rows).toContainEqual(expect.objectContaining({ id: draft.id, title: draft.fields.title }))
})

it('merkt sich den Wunsch nach einer Kopie auch vor der Kürzung eines langen Titels', async () => {
  const { store, api } = await openFeedback(draft)
  store.update({ title: 'X'.repeat(FEEDBACK_LIMITS.title + 1) })
  expect(store.reason).toBe('over-limit')
  store.retry(true)
  expect(api.feedback.save).not.toHaveBeenCalled()
  const fields = { ...draft.fields, title: 'Kopie' }
  const id = '854e26dd-f075-42e5-84ec-a8b50059b0e2'
  api.answer(contract.feedback.save, () => ({ value: { ...draft, id, fields } }))
  store.update({ title: fields.title })
  await flushPromises()
  expect(api.feedback.save).toHaveBeenCalledExactlyOnceWith({ registration: 1, sequence: 1, edit: { fields } })
  expect(store.draft?.id).toBe(id)
  expect(store.rows.map((row) => row.id)).toEqual([id, draft.id])
})
