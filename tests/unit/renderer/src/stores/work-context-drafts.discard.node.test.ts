/** Eine Entscheidung zum Verwerfen gilt nur für die zuvor gesehene Fassung des Entwurfs. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { fakeApi } from '@tests/unit/api-module'
import { deferred } from '@tests/support/deferred'
import { settle } from '@tests/unit/renderer/src/frame/leave-probe.testutil'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { LEAVE_SAVE_MS, useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'

const id = crypto.randomUUID()
const stored = { id: crypto.randomUUID(), base: 1, operationId: crypto.randomUUID(), title: 'Ausgang', changes: [] }

beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  fakeApi().answer(contract.workContexts.discardDraft, () => ({ value: true }))
  return () => {
    vi.useRealTimers()
  }
})

it.each([null, 0, 7])('bindet Verwerfen an den Sicherungsstand der Rückfrage (%s)', async (saved) => {
  const api = fakeApi()
  const drafts = useWorkContextDraftsStore()
  const editing = useEditingStore()
  if (saved !== null) {
    api.answer(contract.workContexts.drafts, () => ({ value: [{ ...stored, saved }] }))
    await drafts.restore(id)
  }
  drafts.rename(id, 1, 'Geändert')
  const draftId = drafts.drafts[id]!.id
  api.answer(contract.workContexts.saveDraft, () => ({ reason: 'storage' }))
  const leaving = drafts.confirmLeave()
  await settle()
  expect(editing.asking).toBeDefined()
  // Ein späteres Sichern erweitert die Zustimmung auch bei unverändertem Text nicht.
  api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 8 } }))
  expect(await drafts.persist(id)).toBe(true)
  editing.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  drafts.leave()
  expect(api.workContexts.discardDraft).toHaveBeenCalledWith({ id, draftId, known: saved })
})

it('verwirft im Editor nur den noch angezeigten Entwurf mit seiner bekannten Fassung', async () => {
  const api = fakeApi()
  const drafts = useWorkContextDraftsStore()
  api.answer(contract.workContexts.drafts, () => ({ value: [{ ...stored, saved: 4 }] }))
  const shown = await drafts.restore(id)
  drafts.rename(id, 1, 'Neu')
  expect(await drafts.discard(id, shown)).toBe(false)
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  expect(await drafts.discard(id, drafts.drafts[id])).toBe(true)
  expect(api.workContexts.discardDraft).toHaveBeenCalledWith({ id, draftId: stored.id, known: 4 })
})

it('legt nach „Verwerfen“ bei einer verspäteten Konfliktmeldung keine Kopie mehr an', async () => {
  const api = fakeApi()
  const drafts = useWorkContextDraftsStore()
  const editing = useEditingStore()
  api.answer(contract.workContexts.drafts, () => ({ value: [{ ...stored, saved: 0 }] }))
  await drafts.restore(id)
  drafts.rename(id, 1, 'Geändert')
  const later = deferred<void>()
  api.answer(contract.workContexts.saveDraft, async ({ draft }) => {
    if (draft.id !== stored.id) return { value: { ...draft, saved: 2 } }
    await later.promise
    return { reason: 'stale' }
  })
  const leaving = drafts.confirmLeave()
  await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
  editing.asking!.resolve('discard')
  expect(await leaving).toBe(true)
  // Die Antwort zum fehlgeschlagenen Sichern kommt erst nach der Zustimmung zum Schließen.
  later.resolve()
  await settle()
  expect(api.workContexts.discardDraft).not.toHaveBeenCalled()
  drafts.leave()
  await settle()
  expect(api.workContexts.saveDraft).toHaveBeenCalledOnce()
  expect(api.workContexts.discardDraft).toHaveBeenCalledWith({ id, draftId: stored.id, known: 0 })
})
