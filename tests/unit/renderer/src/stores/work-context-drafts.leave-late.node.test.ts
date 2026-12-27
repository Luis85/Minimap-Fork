/** Fensterzustimmung und Verwerfen gelten nur für die Arbeitsstandsentwürfe, deren Stand geprüft wurde. */
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { beforeEach, expect, it, vi } from 'vitest'
import { fakeApi, type FakeApi } from '@tests/unit/api-module'
import { deferred } from '@tests/support/deferred'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { LEAVE_SAVE_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'

const a = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const b = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f12'

let api: FakeApi
let drafts: ReturnType<typeof useWorkContextDraftsStore>
let editing: ReturnType<typeof useEditingStore>

beforeEach(() => {
  vi.useFakeTimers()
  api = fakeApi()
  api.app.answerLeave.mockImplementation(() => undefined as never)
  api.app.checkingLeave.mockImplementation(() => undefined as never)
  api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 5 } }))
  api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
  setActivePinia(createPinia())
  editing = useEditingStore()
  drafts = useWorkContextDraftsStore()
  const scope = effectScope()
  scope.run(() => editing.follow())
  return () => {
    scope.stop()
    vi.useRealTimers()
  }
})

const answers = () => api.app.answerLeave.mock.calls.map(([answer]) => answer)

function deferSave(id: string) {
  const started = deferred<void>()
  const release = deferred<void>()
  api.answer(contract.workContexts.saveDraft, async ({ id: context, draft }) => {
    if (context === id) {
      started.resolve()
      await release.promise
    }
    return { value: { ...draft, saved: 5 } }
  })
  return { started: started.promise, finish: () => release.resolve() }
}

function refusingSave() {
  api.answer(contract.workContexts.saveDraft, () => ({ reason: 'storage' }))
  drafts.rename(a, 1, 'Eins')
}

async function startQuestion() {
  refusingSave()
  api.emit('app.leaveRequested', 7)
  await settle()
  expect(editing.asking).toBeDefined()
  expect(api.app.checkingLeave).toHaveBeenCalledWith({ requestId: 7 })
}

it.each([
  ['eine neue ID', false],
  ['eine erneut bearbeitete ID', true]
])('sichert %s nach, solange noch ein anderer Arbeitsstand sichert', async (_fall, existing) => {
  if (existing) drafts.rename(b, 1, 'Erste Fassung')
  drafts.rename(a, 1, 'Anderer Stand')
  const save = deferSave(a)
  api.emit('app.leaveRequested', 7)
  await save.started
  await settle()
  expect(drafts.unsaved).toEqual([a])
  drafts.rename(b, 1, 'Späte Fassung')
  save.finish()
  await settle()

  expect({
    answers: answers(),
    unsaved: drafts.unsaved,
    titles: api.workContexts.saveDraft.mock.calls.map(([input]) => input.draft.title)
  }).toEqual({
    answers: [{ requestId: 7, allowed: true }],
    unsaved: [],
    titles: [...(existing ? ['Erste Fassung'] : []), 'Anderer Stand', 'Späte Fassung']
  })
  expect(editing.asking).toBeUndefined()
})

it.each([
  ['ein neuer Entwurf', b],
  ['eine neue Fassung desselben Entwurfs', a]
])('auch bei offener Frage bleibt %s nach „Verwerfen“ erhalten', async (_fall, id) => {
  await startQuestion()
  drafts.rename(id, 1, 'Späte Fassung')
  editing.asking!.resolve('discard')
  await settle()
  const beforePagehide = answers()
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  drafts.leave()
  await settle()

  expect({
    answers: beforePagehide,
    deleted: api.workContexts.discardDraft.mock.calls.map(([input]) => input.id),
    title: drafts.drafts[id]?.title
  }).toEqual({
    answers: [{ requestId: 7, allowed: false }],
    deleted: [],
    title: 'Späte Fassung'
  })
})

it('behält nach Abbrechen sowohl die geänderte Fassung als auch die neue ID', async () => {
  await startQuestion()
  drafts.rename(a, 1, 'Späte Fassung')
  drafts.rename(b, 1, 'Neuer Stand')
  editing.asking!.resolve('cancel')
  await settle()
  drafts.leave()

  expect(answers()).toEqual([{ requestId: 7, allowed: false }])
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  expect(drafts.drafts[a]?.title).toBe('Späte Fassung')
  expect(drafts.drafts[b]?.title).toBe('Neuer Stand')
})

it('lässt nach „Verwerfen“ und Abbruch einer weiteren Frage auch neu angelegte Arbeitsstände stehen', async () => {
  const later = deferred<boolean>()
  editing.addLeaveCheck(
    () => later.promise,
    () => true
  )
  await startQuestion()
  editing.asking!.resolve('discard')
  await settle()
  expect(answers()).toEqual([])
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  drafts.rename(b, 1, 'Neuer Stand')
  later.resolve(false)
  await settle()
  drafts.leave()

  expect(answers()).toEqual([{ requestId: 7, allowed: false }])
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  expect(drafts.drafts[a]?.title).toBe('Eins')
  expect(drafts.drafts[b]?.title).toBe('Neuer Stand')
})

it.each([
  ['eine neue ID', b],
  ['dieselbe ID', a]
])('widerruft im ersten Fenster bei Eingabe für %s nach der Zustimmung', async (_fall, id) => {
  await startQuestion()
  editing.asking!.resolve('discard')
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()

  drafts.rename(id, 1, 'Späte Fassung')

  expect(answers()).toEqual([
    { requestId: 7, allowed: true },
    { requestId: 7, allowed: false }
  ])
  expect(drafts.drafts[id]?.title).toBe('Späte Fassung')
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
})

it('verwirft nach Zustimmung keinen später übernommenen Entwurf desselben Arbeitsstands', async () => {
  const other = { id: b, base: 1, operationId: b, title: 'Aus anderem Fenster', changes: [], saved: 4 }
  api.answer(contract.workContexts.drafts, () => ({ value: [other] }))
  await startQuestion()
  editing.asking!.resolve('discard')
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])

  api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 5 } }))
  await drafts.loadStored(a)
  expect(await drafts.adopt(a, other.id)).toBe(true)
  expect(drafts.drafts[a]?.id).toBe(other.id)

  drafts.leave()
  await settle()
  expect(api.workContexts.discardDraft).not.toHaveBeenCalledWith({ id: a, draftId: other.id })
})

it('sichert eine weitere Eingabe während des Schreibens derselben ID nach', async () => {
  drafts.rename(a, 1, 'Vorher')
  const save = deferSave(a)
  api.emit('app.leaveRequested', 7)
  await save.started
  drafts.rename(a, 1, 'Nachher')
  save.finish()
  await settle()
  expect(api.workContexts.saveDraft.mock.calls.map(([input]) => input.draft.title)).toEqual(['Vorher', 'Nachher'])
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])
  expect(drafts.unsaved).toEqual([])
})

it('lässt beim Verwerfen den erfolgreich gesicherten zweiten Arbeitsstand bestehen', async () => {
  drafts.rename(a, 1, 'Fehler')
  drafts.rename(b, 1, 'Gelingt')
  api.answer(contract.workContexts.saveDraft, ({ id, draft }) =>
    id === a ? { reason: 'storage' } : { value: { ...draft, saved: 8 } }
  )
  api.emit('app.leaveRequested', 7)
  await settle()
  expect(drafts.unsaved).toEqual([a])
  editing.asking!.resolve('discard')
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])
  drafts.leave()
  await settle()
  expect(api.workContexts.discardDraft.mock.calls.map(([input]) => input.id)).toEqual([a])
})

it('begrenzt auch das Nachsichern auf die ursprüngliche Frist', async () => {
  drafts.rename(a, 1, 'Vorher')
  const first = deferred<void>()
  const later = deferred<void>()
  api.answer(contract.workContexts.saveDraft, async ({ draft }) => {
    await (draft.title === 'Vorher' ? first.promise : later.promise)
    return { value: { ...draft, saved: 9 } }
  })
  api.emit('app.leaveRequested', 7)
  await settle()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS - 2)
  drafts.rename(a, 1, 'Später')
  first.resolve()
  await settle()
  expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(2)
  expect(editing.asking).toBeUndefined()
  await vi.advanceTimersByTimeAsync(2)
  expect(answers()).toEqual([])
  expect(editing.asking).toBeDefined()
  editing.asking!.resolve('cancel')
  await settle()
  later.resolve()
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: false }])
  expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(2)
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  expect(drafts.drafts[a]?.title).toBe('Später')
})

it.each([
  ['die Schlussfrage', true],
  ['das Seitenende', false]
])('%s wartet eine laufende Sicherung ab und schreibt dieselbe Fassung nicht erneut', async (_when, check) => {
  drafts.rename(a, 1, 'Gesichert')
  const save = deferSave(a)
  const first = drafts.persist(a)
  await save.started
  if (check) api.emit('app.leaveRequested', 7)
  else drafts.leave()
  await settle()
  expect(answers()).toEqual([])
  save.finish()
  expect(await first).toBe(true)
  await settle()
  expect(answers()).toEqual(check ? [{ requestId: 7, allowed: true }] : [])
  expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
  expect(drafts.unsaved).toEqual([])
})

it('widerruft nach einem bloßen Lesen bei neuer Eingabe und sichert sie trotz fremden Verwerfens', async () => {
  const stored = { id: b, base: 1, operationId: b, title: 'Ausgang', changes: [], saved: 0 }
  api.answer(contract.workContexts.drafts, () => ({ value: [stored] }))
  await drafts.restore(a)
  api.emit('app.leaveRequested', 7)
  await settle()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])
  // Ein anderes Fenster verwirft die gesicherte Zeile. Die neue Eingabe braucht nun eine eigene.
  api.answer(contract.workContexts.saveDraft, ({ draft }) =>
    draft.id === b ? { reason: 'stale' } : { value: { ...draft, saved: 1 } }
  )
  drafts.rename(a, 1, 'Späte Fassung')
  expect(answers()).toEqual([
    { requestId: 7, allowed: true },
    { requestId: 7, allowed: false }
  ])
  drafts.leave()
  await settle()
  const sent = api.workContexts.saveDraft.mock.calls.map(([input]) => input.draft)
  expect(sent).toHaveLength(2)
  expect(sent[0]).toMatchObject({ id: b, known: 0, title: 'Späte Fassung' })
  expect(sent[1]?.id).not.toBe(b)
  expect(sent[1]?.title).toBe('Späte Fassung')
  expect(drafts.unsaved).toEqual([])
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
})

it('schreibt bei einer Eingabe während der Sicherung bis zum Seitenende nur die letzte Fassung nach', async () => {
  drafts.rename(a, 1, 'Vorher')
  const save = deferSave(a)
  const first = drafts.persist(a)
  await save.started
  drafts.rename(a, 1, 'Nachher')
  drafts.leave()
  save.finish()
  await first
  await settle()
  const sent = api.workContexts.saveDraft.mock.calls.map(([input]) => input.draft)
  expect(sent.map((draft) => draft.title)).toEqual(['Vorher', 'Nachher'])
  expect(sent[1]).toMatchObject({ id: sent[0]!.id, known: 5 })
  expect(drafts.unsaved).toEqual([])
})

it('fragt nach Ablauf der Frist nicht mehr zu einem inzwischen in einem anderen Fenster gelöschten Stand', async () => {
  drafts.rename(a, 1, 'Wird gelöscht')
  const save = deferSave(a)
  api.emit('app.leaveRequested', 7)
  await save.started
  drafts.forget(a)
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  expect(editing.asking).toBeUndefined()
  expect(answers()).toEqual([{ requestId: 7, allowed: true }])
  save.finish()
  await settle()
  drafts.leave()
  await settle()
  expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  expect(drafts.drafts[a]).toBeUndefined()
})
