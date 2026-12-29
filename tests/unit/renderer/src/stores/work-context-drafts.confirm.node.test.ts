/**
 * Bestätigen, während andere Entwürfe desselben Fensters offen oder das Fenster im Schließen ist (native-agent-sessions/105):
 * Nichts Bestätigtes geht verloren, und nichts entsteht zweimal.
 */
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import {
  CONFIRM_WAIT_MS,
  DRAFT_DELAY_MS,
  LEAVE_SAVE_MS,
  useWorkContextDraftsStore
} from '@src/renderer/src/stores/work-context-drafts'

const id = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const entry = { id: '5e1f0a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b', section: 'notes', text: 'a' }
const context = {
  id,
  projectId: '0c1a5f2e-62d6-4f7b-9a26-0e0f7a6f5e11',
  title: 'Stand',
  revision: 1,
  created: 1,
  updated: 1,
  entries: [entry],
  conflicts: []
}
const edit = (text: string) => ({ kind: 'edit', id: entry.id, text }) as const

let api: FakeApi
beforeEach(() => {
  vi.useFakeTimers()
  api = fakeApi()
  setActivePinia(createPinia())
  api.answer(contract.workContexts.saveDraft, ({ draft }) => ({ value: { ...draft, saved: 5 } }))
  api.answer(contract.workContexts.discardDraft, () => ({ value: true }))
})
afterEach(() => vi.useRealTimers())

describe('Entwürfe beim Bestätigen (Ticket 105)', () => {
  it('eine eigene, aber ältere Zeile nimmt nach dem Abgleich nichts Bestätigtes zurück', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = (text: string) =>
      ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
    const [one, two] = [added('eins'), added('zwei')]
    let answer = () => {}
    let rows: never[] = []
    api.answer(
      contract.workContexts.saveDraft,
      ({ draft: { known: _known, ...draft } }) =>
        new Promise((resolve) => {
          answer = () => {
            rows = [{ ...draft, saved: 5 }] as never[]
            resolve({ value: { ...draft, saved: 5 } })
          }
        })
    )
    api.answer(contract.workContexts.drafts, () => ({ value: rows }))
    drafts.change(id, 1, one)
    const older = drafts.drafts[id]!.id
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    drafts.change(id, 1, two)
    // Das Sichern von „eins“ antwortet erst, nachdem das nächste schon lief: Dessen Stand fehlt, der Entwurf gabelt.
    const saveOne = answer
    let saved = 5
    api.answer(contract.workContexts.saveDraft, ({ draft }) =>
      draft.id === older ? { reason: 'stale' } : { value: { ...draft, saved: ++saved } }
    )
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS + LEAVE_SAVE_MS)
    saveOne()
    await vi.advanceTimersByTimeAsync(0)
    expect(drafts.drafts[id]!.id).not.toBe(older)
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    await drafts.commit(id)
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, older)).toBe(true)
    let revision = 1
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: ++revision } }))
    await drafts.commit(id)
    const sent = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call.changes)
    expect(sent.slice(1)).toEqual([[one, two], [one]])
  })
  it('auch eine ältere Zeile, die inzwischen weiter bearbeitet wurde, nimmt nichts Bestätigtes zurück', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = (text: string) =>
      ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
    const [one, two, three] = [added('eins'), added('zwei'), added('drei')]
    const rows = new Map<string, { id: string; saved: number }>()
    let saved = 0
    let older = ''
    let isStale = false
    api.answer(contract.workContexts.saveDraft, ({ draft: { known: _known, ...draft } }) => {
      if (isStale && draft.id === older) return { reason: 'stale' }
      const row = { ...draft, saved: ++saved }
      rows.set(draft.id, row)
      return { value: row }
    })
    api.answer(contract.workContexts.drafts, () => ({ value: [...rows.values()] as never }))
    const pause = () => vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    drafts.change(id, 1, one)
    older = drafts.drafts[id]!.id
    await pause()
    isStale = true
    drafts.change(id, 1, two)
    await pause()
    isStale = false
    const newer = drafts.drafts[id]!.id
    expect(newer).not.toBe(older)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, older)).toBe(true)
    drafts.change(id, 1, three)
    await pause()
    expect(await drafts.adopt(id, newer)).toBe(true)
    api.answer(contract.workContexts.update, () => ({ reason: 'storage' }))
    await drafts.commit(id)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, older)).toBe(true)
    let revision = 1
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: ++revision } }))
    await drafts.commit(id)
    const sent = vi.mocked(api.workContexts.update).mock.calls.map(([call]) => call.changes)
    expect(sent.slice(1)).toEqual([
      [one, two],
      [one, three]
    ])
  })
  it('ein Rest von früher nimmt nichts zurück, wenn der bestätigte Entwurf noch einmal bestätigt wird', async () => {
    const drafts = useWorkContextDraftsStore()
    const added = (text: string) =>
      ({ kind: 'add', entry: { id: crypto.randomUUID(), section: 'notes', text } }) as const
    const [one, two] = [added('eins'), added('zwei')]
    const rows = new Map<string, { id: string; saved: number }>()
    const saves: (() => void)[] = []
    const updates: (() => void)[] = []
    api.answer(contract.workContexts.saveDraft, ({ draft: { known: _known, ...draft } }) => {
      if (rows.has(draft.id)) return { reason: 'stale' }
      const row = { ...draft, saved: rows.size + 1 }
      rows.set(draft.id, row)
      // Nur das erste Sichern antwortet spät: Die Bestätigung kennt seine Zeile nicht, und sie bleibt stehen.
      return row.saved > 1 ? { value: row } : new Promise((resolve) => saves.push(() => resolve({ value: row })))
    })
    api.answer(contract.workContexts.drafts, () => ({ value: [...rows.values()] as never }))
    api.answer(
      contract.workContexts.update,
      () => new Promise((resolve) => updates.push(() => resolve({ value: { ...context, revision: 2 } })))
    )
    const answered = async (done: Promise<unknown>) => {
      updates.shift()!()
      await done
    }
    drafts.change(id, 1, one)
    const older = drafts.drafts[id]!.id
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const first = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    saves[0]!()
    drafts.change(id, 1, two)
    await answered(first)
    await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
    const rest = drafts.drafts[id]!.id
    expect(rest).not.toBe(older)
    await drafts.loadStored(id)
    expect(await drafts.adopt(id, older)).toBe(true)
    const again = drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    expect(await drafts.adopt(id, rest)).toBe(true)
    await answered(again)
    expect(drafts.drafts[id]).toMatchObject({ id: rest, changes: [two] })
  })
  it('ein bestätigter Entwurf steht nicht mehr in der gelesenen Liste, eine neuere Fassung derselben Zeile schon', async () => {
    const drafts = useWorkContextDraftsStore()
    const other = { id: crypto.randomUUID(), base: 1, operationId: crypto.randomUUID(), changes: [edit('Y')], saved: 2 }
    let newer = 0
    api.answer(contract.workContexts.update, () => ({ value: { ...context, revision: 2 } }))
    api.answer(contract.workContexts.drafts, () => {
      const { [id]: open } = drafts.drafts
      return { value: [other, { ...open!, saved: 5 + newer }] }
    })
    for (newer of [0, 1]) {
      drafts.change(id, 1, edit('b'))
      const mine = drafts.drafts[id]!.id
      await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
      // Der Fokus liest die Liste neu, jetzt mit der eigenen Zeile; bei `newer` sicherte sie inzwischen ein anderes Fenster.
      await drafts.loadStored(id)
      await drafts.commit(id)
      expect(drafts.storedDrafts[id]!.map((row) => row.id)).toEqual(newer ? [other.id, mine] : [other.id])
    }
  })
  it('schließen sichert Gesichertes nicht noch einmal: Ein anderes Fenster kann es inzwischen bestätigt haben', async () => {
    const drafts = useWorkContextDraftsStore()
    const row = { id: crypto.randomUUID(), base: 1, operationId: crypto.randomUUID(), changes: [edit('b')], saved: 3 }
    api.answer(contract.workContexts.drafts, () => ({ value: [row] }))
    api.answer(contract.workContexts.saveDraft, ({ draft }) =>
      draft.id === row.id ? { reason: 'stale' } : { value: { ...draft, saved: 9 } }
    )
    await drafts.restore(id)
    expect(await drafts.confirmLeave()).toBe(true)
    drafts.leave()
    await vi.advanceTimersByTimeAsync(LEAVE_SAVE_MS)
    expect(api.workContexts.saveDraft).not.toHaveBeenCalled()
    // Was danach getippt wird, geht weiter unter eigener ID.
    drafts.change(id, 1, edit('c'))
    expect(await drafts.confirmLeave()).toBe(true)
    expect(drafts.drafts[id]!.id).not.toBe(row.id)
  })
  it('gelingt eine langsame Bestätigung doch, fragt das Schließen nicht nach', async () => {
    const drafts = useWorkContextDraftsStore()
    let answer = () => {}
    api.answer(
      contract.workContexts.update,
      () => new Promise((resolve) => (answer = () => resolve({ value: { ...context, revision: 2 } })))
    )
    let store = () => {}
    api.answer(
      contract.workContexts.saveDraft,
      ({ draft }) => new Promise((resolve) => (store = () => resolve({ value: { ...draft, saved: 5 } })))
    )
    drafts.change(id, 1, edit('b'))
    void drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    const leaving = drafts.confirmLeave()
    await vi.advanceTimersByTimeAsync(CONFIRM_WAIT_MS)
    answer()
    await vi.advanceTimersByTimeAsync(0)
    store()
    expect(await leaving).toBe(true)
    expect(useEditingStore().asking).toBeUndefined()
  })
  it.each([true, false])(
    'bestätigt und gleich geschlossen: Der bestätigte Entwurf entsteht nicht noch einmal (vorher gesichert: %s)',
    async (isSaved) => {
      const drafts = useWorkContextDraftsStore()
      let answer = () => {}
      api.answer(
        contract.workContexts.update,
        () => new Promise((resolve) => (answer = () => resolve({ value: { ...context, revision: 2 } })))
      )
      drafts.change(id, 1, edit('b'))
      if (isSaved) await vi.advanceTimersByTimeAsync(DRAFT_DELAY_MS)
      const before = vi.mocked(api.workContexts.saveDraft).mock.calls.length
      const done = drafts.commit(id)
      await vi.advanceTimersByTimeAsync(0)
      const leaving = drafts.confirmLeave()
      await vi.advanceTimersByTimeAsync(CONFIRM_WAIT_MS - 1)
      answer()
      expect(await leaving).toBe(true)
      drafts.leave()
      await done
      expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(before)
      expect(drafts.unsaved).toEqual([])
    }
  )
  it('sichert beim Schließen doch, wenn die Bestätigung nicht antwortet oder scheitert', async () => {
    const drafts = useWorkContextDraftsStore()
    let answer = () => {}
    api.answer(
      contract.workContexts.update,
      () => new Promise((resolve) => (answer = () => resolve({ reason: 'storage' })))
    )
    drafts.change(id, 1, edit('b'))
    void drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    const leaving = drafts.confirmLeave()
    await vi.advanceTimersByTimeAsync(CONFIRM_WAIT_MS)
    expect(await leaving).toBe(true)
    expect(api.workContexts.saveDraft).toHaveBeenCalledTimes(1)
    answer()
    await vi.advanceTimersByTimeAsync(0)
    // Endet die Seite ohne Rückfrage, geht Ungesichertes sofort hinaus.
    drafts.change(id, 1, edit('c'))
    void drafts.commit(id)
    await vi.advanceTimersByTimeAsync(0)
    vi.mocked(api.workContexts.saveDraft).mockClear()
    // Auch wenn schon ein Sichern auf die Antwort wartet.
    void drafts.persist(id)
    drafts.leave()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.workContexts.saveDraft).toHaveBeenCalledWith({
      id,
      draft: expect.objectContaining({ changes: [edit('c')].map((change) => ({ ...change, base: 1 })) })
    })
  })
})
