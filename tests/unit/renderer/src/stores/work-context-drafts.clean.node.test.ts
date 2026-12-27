/** Ein bereits gesicherter Arbeitsstandsentwurf gehört beim Schließen weder zur Sicherung noch zur Rückfrage. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { deferred } from '@tests/support/deferred'
import { useFakeApi } from '@tests/unit/api-module'
import { createFakeApi, type FakeApi } from '@tests/unit/fake-api'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { LEAVE_SAVE_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'

const id = crypto.randomUUID()
const stored = {
  id: crypto.randomUUID(),
  base: 1,
  operationId: crypto.randomUUID(),
  title: 'Ausgang',
  changes: [],
  saved: 0
}
const requests = contract.workContexts
let api: FakeApi

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  api = useFakeApi(createFakeApi())
  api.answer(requests.drafts, () => ({ value: [stored] }))
  api.answer(requests.discardDraft, () => ({ value: true }))
  return () => {
    vi.useRealTimers()
  }
})

it('lässt beim Verwerfen eines zweiten Entwurfs den unveränderten im Archiv bestehen', async () => {
  const drafts = useWorkContextDraftsStore()
  const editing = useEditingStore()
  const other = crypto.randomUUID()
  await drafts.restore(id)
  drafts.rename(other, 1, 'Noch ungesichert')
  const changed = drafts.drafts[other]!
  expect(drafts.unsaved).toEqual([other])
  // Der erste Stand ist archiviert, den zweiten hat ein anderes Fenster inzwischen abgeschlossen.
  api.answer(requests.saveDraft, () => ({ reason: 'denied', cause: 'closed' }))
  const leaving = drafts.confirmLeave()
  await settle()
  const asked = [...drafts.unsaved]
  editing.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  drafts.leave()
  await settle()
  expect(api.workContexts.discardDraft.mock.calls.map(([input]) => input)).toEqual([
    { id: other, draftId: changed.id, known: null }
  ])
  expect(asked).toEqual([other])
  expect(api.workContexts.saveDraft.mock.calls.map(([input]) => input.id)).toEqual([other])
})

it.each([
  ['beim Schließen', true],
  ['allein am Seitenende', false]
])('legt den im anderen Fenster verworfenen Entwurf %s nicht neu an', async (_when, check) => {
  const drafts = useWorkContextDraftsStore()
  const other = useWorkContextDraftsStore(createPinia())
  const shown = await drafts.restore(id)
  expect(await other.discard(id, await other.restore(id))).toBe(true)
  expect(api.workContexts.discardDraft).toHaveBeenCalledWith({ id, draftId: stored.id, known: 0 })
  api.answer(requests.saveDraft, ({ draft }) =>
    draft.id === stored.id ? { reason: 'stale' } : { value: { ...draft, saved: 1 } }
  )
  if (check) expect(await drafts.confirmLeave()).toBe(true)
  drafts.leave()
  await settle()
  expect(api.workContexts.saveDraft).not.toHaveBeenCalled()
  expect(drafts.drafts[id]).toBe(shown)
})

it('wechselt nach der Zustimmung zwischen zwei gesicherten Entwürfen ohne Schreiben', async () => {
  const drafts = useWorkContextDraftsStore()
  const revoke = vi.fn()
  const latest = { ...stored, id: crypto.randomUUID(), title: 'Später', saved: 1 }
  api.answer(requests.drafts, () => ({ value: [stored, latest] }))
  expect((await drafts.restore(id))?.id).toBe(latest.id)
  expect(await drafts.confirmLeave(revoke)).toBe(true)
  expect(await drafts.adopt(id, stored.id)).toBe(true)
  expect(revoke).toHaveBeenCalledOnce()
  drafts.leave()
  await settle()
  expect(drafts.drafts[id]?.id).toBe(stored.id)
  expect(api.workContexts.saveDraft).not.toHaveBeenCalled()
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
})

it('sichert eine neu vergebene Vorgangskennung und widerruft die frühere Zustimmung', async () => {
  const drafts = useWorkContextDraftsStore()
  const revoke = vi.fn()
  await drafts.restore(id)
  expect(await drafts.confirmLeave(revoke)).toBe(true)
  api.answer(requests.update, () => ({ reason: 'operation-reused' }))
  expect(await drafts.commit(id)).toBeUndefined()
  await settle()
  const next = drafts.drafts[id]!
  expect(revoke).toHaveBeenCalledOnce()
  expect(next.operationId).not.toBe(stored.operationId)
  expect(api.workContexts.saveDraft).toHaveBeenCalledWith({ id, draft: { ...next, known: 0 } })
  expect(drafts.unsaved).toEqual([])
})

it.each(['stale', 'storage'] as const)(
  'eine verspätete Ablehnung (%s) berührt den inzwischen gesicherten Entwurf nicht',
  async (reason) => {
    const drafts = useWorkContextDraftsStore()
    const release = deferred<void>()
    api.answer(requests.saveDraft, async () => {
      await release.promise
      return { reason }
    })
    drafts.rename(id, 1, 'Eingabe')
    const draft = drafts.drafts[id]
    const first = drafts.persist(id)
    await settle()
    api.answer(requests.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 1 } }))
    const retry = drafts.persist(id)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(await retry).toBe(true)
    release.resolve()
    await first
    expect(drafts.unsaved).toEqual([])
    expect(drafts.drafts[id]).toBe(draft)
    expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(2)
  }
)

it.each(['Eingabe', 'Löschung'])('beachtet vor der Übernahme noch eine spätere %s', async (change) => {
  const drafts = useWorkContextDraftsStore()
  const other = { ...stored, id: crypto.randomUUID(), saved: 1, title: 'Auswahl' }
  api.answer(requests.drafts, () => ({ value: [other] }))
  await drafts.loadStored(id)
  const release = deferred<void>()
  api.answer(requests.saveDraft, async ({ draft }) => {
    await release.promise
    return { value: { ...draft, saved: 2 } }
  })
  drafts.rename(id, 1, 'Erste Eingabe')
  const saving = drafts.persist(id)
  const taking = drafts.adopt(id, other.id)
  if (change === 'Löschung') drafts.forget(id)
  release.resolve()
  await saving
  // Die nachgereihte Sicherung ist fertig. Die Übernahme steht noch aus.
  if (change === 'Eingabe') drafts.rename(id, 1, 'Spätere Eingabe')
  expect(await taking).toBe(false)
  if (change === 'Löschung') {
    expect(drafts.drafts[id]).toBeUndefined()
    expect(drafts.storedDrafts[id]).toBeUndefined()
    return
  }
  expect(drafts.drafts[id]?.title).toBe('Spätere Eingabe')
  expect(drafts.unsaved).toEqual([id])
  expect(await drafts.confirmLeave()).toBe(true)
  expect(api.workContexts.saveDraft).toHaveBeenLastCalledWith({
    id,
    draft: expect.objectContaining({ title: 'Spätere Eingabe', known: 2 })
  })
})

it.each(['Sicherung', 'Ablehnung'])(
  'eine alte %s nach der Wiederanlage betrifft nicht den neuen Entwurf',
  async (kind) => {
    const drafts = useWorkContextDraftsStore()
    const release = deferred<void>()
    await drafts.restore(id)
    api.answer(requests.saveDraft, async ({ draft }) => {
      await release.promise
      return kind === 'Sicherung' ? { value: { ...draft, saved: 1 } } : { reason: 'stale' }
    })
    drafts.rename(id, 1, 'Frühere Eingabe')
    const old = drafts.persist(id)
    await settle()
    expect(await drafts.discard(id, drafts.drafts[id])).toBe(true)
    const next = { ...stored, saved: 2, title: 'Wieder angelegt' }
    api.answer(requests.drafts, () => ({ value: [next] }))
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, stored.id)).toBe(true)
    if (kind === 'Ablehnung') drafts.rename(id, 1, 'Neue Eingabe')
    const shown = drafts.drafts[id]
    api.answer(requests.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 3 } }))
    release.resolve()
    await old
    expect(drafts.drafts[id]).toBe(shown)
    expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
    expect(await drafts.discard(id, shown)).toBe(true)
    expect(api.workContexts.discardDraft).toHaveBeenLastCalledWith({ id, draftId: stored.id, known: 2 })
  }
)

it.each(['ohne Eingabe', 'mit anderem Titel', 'mit Rückkehr zum Titel'])(
  'beachtet beim Übernehmen nach einer Verzweigung den Eingabestand (%s)',
  async (change) => {
    const drafts = useWorkContextDraftsStore()
    const other = { ...stored, id: crypto.randomUUID(), saved: 1, title: 'Auswahl' }
    await drafts.restore(id)
    api.answer(requests.drafts, () => ({ value: [stored, other] }))
    await drafts.loadStored(id)
    const release = deferred<void>()
    api.answer(requests.saveDraft, async ({ draft }) => {
      if (draft.id !== stored.id) return { value: { ...draft, saved: 3 } }
      await release.promise
      return { reason: 'stale' }
    })
    drafts.rename(id, 1, 'Lokal')
    const taking = drafts.adopt(id, other.id)
    await settle()
    if (change !== 'ohne Eingabe') drafts.rename(id, 1, 'Neuer Titel')
    if (change === 'mit Rückkehr zum Titel') drafts.rename(id, 1, 'Lokal')
    release.resolve()
    expect(await taking).toBe(change === 'ohne Eingabe')
    const saved = api.workContexts.saveDraft.mock.calls[1]![0].draft
    expect(saved.id).not.toBe(stored.id)
    expect(saved.title).toBe(change === 'mit anderem Titel' ? 'Neuer Titel' : 'Lokal')
    expect(drafts.drafts[id]?.title).toBe(change === 'ohne Eingabe' ? other.title : saved.title)
    expect(drafts.unsaved).toEqual([])
  }
)
