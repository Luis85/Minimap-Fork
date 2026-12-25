/** Das Fenster sagt ohne Rückfrage, ob es Ungespeichertes hat (`app.unsavedRequested`, agenten-zugriff/33). */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import type { EditGuard } from '@src/renderer/src/explorer/edit-guard'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useWorkContextDraftsStore } from '@src/renderer/src/stores/work-context-drafts'
import { fakeApi } from '../../../api-module'

let editing: ReturnType<typeof useEditingStore>
beforeEach(() => {
  setActivePinia(createPinia())
  fakeApi().app.answerUnsaved.mockImplementation(() => undefined as never)
  editing = useEditingStore()
  editing.follow()
})

let requestId = 0
/** Was das Fenster antwortet, gleich beim Ereignis. */
function unsaved(): boolean | undefined {
  const api = fakeApi()
  api.emit('app.unsavedRequested', ++requestId)
  const answer = api.app.answerUnsaved.mock.lastCall?.[0]
  expect(answer?.requestId).toBe(requestId)
  return answer?.unsaved
}

it('ein leeres Fenster hat nichts Ungespeichertes', () => {
  expect(unsaved()).toBe(false)
})

it('eine geänderte Datei zählt, auch mit „Automatisch speichern“; sie wird weder gespeichert noch erfragt', () => {
  const state = { dirty: true }
  const save = vi.fn(async () => true)
  const guard = {
    path: 'a.md',
    name: 'a.md',
    isDirty: () => state.dirty,
    canAutoSave: () => true,
    save,
    autoSave: save
  }
  editing.register('p1', guard as Partial<EditGuard> as EditGuard)
  expect(unsaved()).toBe(true)
  expect(save).not.toHaveBeenCalled()
  expect(editing.asking).toBeUndefined()
  state.dirty = false
  expect(unsaved()).toBe(false)
})

it('eine weitere Ansicht zählt nach ihrer Auskunft; ihr Wächter fragt nicht', () => {
  const state = { unsaved: true }
  const check = vi.fn(async () => true)
  const forget = editing.addLeaveCheck(check, () => state.unsaved)
  expect(unsaved()).toBe(true)
  state.unsaved = false
  expect(unsaved()).toBe(false)
  state.unsaved = true
  forget()
  expect(unsaved()).toBe(false)
  expect(check).not.toHaveBeenCalled()
})

it('eine Canvas zählt, solange sie Ungespeichertes hat oder nichts dazu sagt', () => {
  const guards = useLeaveGuardsStore()
  const leave = async () => true
  guards.registerLeaveGuard('p1', leave, () => false)
  expect(unsaved()).toBe(false)
  guards.registerLeaveGuard('p1', leave, () => true)
  expect(unsaved()).toBe(true)
  guards.registerLeaveGuard('p1', leave)
  expect(unsaved()).toBe(true)
})

it('ein Arbeitsstand zählt, bis sein Entwurf gesichert ist', () => {
  const drafts = useWorkContextDraftsStore()
  drafts.rename('ctx', 1, 'Neuer Titel')
  expect(unsaved()).toBe(true)
  drafts.forget('ctx')
  expect(unsaved()).toBe(false)
})
