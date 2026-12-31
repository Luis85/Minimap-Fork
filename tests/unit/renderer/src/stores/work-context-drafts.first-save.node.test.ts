/** Die erste Sicherung ist dem Fenster unbekannt, die Bestätigung desselben Vorgangs ebenfalls (121, 124). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import type { WorkContextDraftState } from '@src/shared/work-contexts/entries'
import { added, delaySave, openWindow, saved, twoWindows, type Drafts } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

type SavePath = 'A' | 'F' | 'F-A' | 'unverändert'

function expectSecondSave(
  field: string,
  path: SavePath,
  note: ReturnType<typeof added>,
  initial: WorkContextDraftState,
  middle: WorkContextDraftState,
  latest: WorkContextDraftState
) {
  if (path === 'F-A') {
    expect(middle.saved).toBeGreaterThan(initial.saved)
    expect(latest.saved).toBeGreaterThan(middle.saved)
    expect(latest).toEqual({ ...initial, saved: latest.saved })
  } else if (path === 'F') {
    expect(latest.saved).toBeGreaterThan(initial.saved)
    expect(latest.id).toBe(initial.id)
    expect(field === 'Titel' ? latest.title : latest.changes).toEqual(
      field === 'Titel' ? 'F' : [{ kind: 'add', entry: { ...note.entry, text: 'F' } }]
    )
  } else expect(latest).toEqual(initial)
}

/** Fenster zwei behält A, sichert F oder wechselt über F wieder zu A. */
async function saveInSecondWindow(
  second: Drafts,
  id: string,
  field: string,
  path: SavePath,
  note: ReturnType<typeof added>
) {
  const initial = second.storedDrafts[id]![0]!
  async function write(text: string) {
    if (field === 'Titel') second.rename(id, 1, text)
    else second.change(id, 1, { kind: 'edit', id: note.entry.id, text })
    expect(await second.persist(id)).toBe(true)
    return (await second.loadStored(id))![0]!
  }
  const middle = path === 'F-A' ? await write('F') : initial
  const latest = path === 'unverändert' ? initial : await write(path === 'F' ? 'F' : 'A')
  expectSecondSave(field, path, note, initial, middle, latest)
  return latest
}

/** Fenster eins erhält weder die Sicherungsantwort noch die Bestätigungsantwort. Dazwischen sichert Fenster zwei. */
async function savedAgain(field: string, path: SavePath) {
  const { first, second, id, api, save, confirm } = await twoWindows()
  api.answer(contract.workContexts.saveDraft, async (request) => {
    api.answer(contract.workContexts.saveDraft, save)
    expect(await save(request)).toHaveProperty('value')
    return { reason: 'storage' }
  })
  const note = added('A')
  if (field === 'Titel') first.rename(id, 1, 'A')
  else first.change(id, 1, note)
  expect(await first.persist(id)).toBe(false)
  const original = first.drafts[id]!
  expect(await second.restore(id)).toEqual(original)
  const latest = await saveInSecondWindow(second, id, field, path, note)
  api.answer(contract.workContexts.update, async (request) => {
    api.answer(contract.workContexts.update, confirm)
    await confirm(request)
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  expect(vi.mocked(api.workContexts.update).mock.calls[0]![0].draftSaved).toBeUndefined()
  const expected = field === 'Titel' ? { title: 'A', entries: [] } : { title: 'S', entries: [note.entry] }
  async function checkConfirmed() {
    expect(await api.workContexts.read({ id })).toMatchObject({ value: { ...expected, revision: 2, conflicts: [] } })
  }
  await checkConfirmed()
  expect(await first.loadStored(id)).toEqual([latest])
  return { first, id, api, original, latest, save, confirm, checkConfirmed }
}

for (const field of ['Titel', 'Eintrag']) {
  it.each([
    ['Bestätigen', 'F-A'],
    ['Verwerfen', 'F-A'],
    ['Bestätigen', 'F'],
    ['Verwerfen', 'F']
  ] as const)(`${field} nach zwei verlorenen Antworten: %s schützt die fremde Sicherung (%s)`, async (action, path) => {
    const { first, id, api, original, latest, checkConfirmed } = await savedAgain(field, path)
    if (action === 'Bestätigen') {
      expect(await first.commit(id)).toMatchObject({ revision: 2, conflicts: [] })
      expect(api.workContexts.update).toHaveBeenCalledTimes(2)
      expect(vi.mocked(api.workContexts.update).mock.calls[1]![0].operationId).toBe(original.operationId)
    } else {
      expect(await first.discard(id)).toBe(false)
      expect(first.newer).toContain(original.id)
    }
    await checkConfirmed()
    expect(await openWindow().loadStored(id)).toEqual([latest])
  })

  it.each(['A', 'unverändert'] as const)(
    `${field} nach zwei verlorenen Antworten: gleiches A bleibt ein Vorgang (%s)`,
    async (path) => {
      const { first, id, api, original, latest, checkConfirmed } = await savedAgain(field, path)
      expect(await first.commit(id)).toMatchObject({ revision: 2, conflicts: [] })
      expect(api.workContexts.update).toHaveBeenCalledTimes(2)
      expect(vi.mocked(api.workContexts.update).mock.calls[1]![0]).toMatchObject({
        operationId: original.operationId,
        draftSaved: latest.saved
      })
      await checkConfirmed()
      expect(await openWindow().loadStored(id)).toEqual([])
    }
  )
}

it.each([false, true])(
  'der Altentwurf ohne Titelbasis lässt fremden Text stehen (erneute Eingabe: %s)',
  async (again) => {
    const { first, id, api, save, confirm, adopt } = await twoWindows()
    const draft = { id: crypto.randomUUID(), operationId: crypto.randomUUID(), base: 1, title: 'A', changes: [] }
    expect(await save({ id, draft })).toHaveProperty('value')
    expect(await confirm({ ...draft, id, draftId: draft.id })).toMatchObject({ value: { revision: 2 } })
    await adopt(first)
    expect(first.drafts[id]).toEqual(draft)
    if (again) {
      first.rename(id, 1, 'A')
      expect(first.drafts[id]).toEqual({ ...draft, operationId: expect.any(String), titleBase: 2 })
      expect(first.drafts[id]!.operationId).not.toBe(draft.operationId)
    }
    const known = first.storedDrafts[id]![0]!.saved
    expect(await save({ id, draft: { ...draft, known, title: 'F' } })).toHaveProperty('value')
    expect(await first.commit(id)).toMatchObject({ title: 'A', revision: 2 })
    expect(api.workContexts.update).toHaveBeenCalledOnce()
    const operation = vi.mocked(api.workContexts.update).mock.calls[0]![0].operationId
    expect(operation === draft.operationId).toBe(!again)
    expect(await openWindow().loadStored(id)).toMatchObject([{ ...draft, title: 'F' }])
  }
)

it('führt A nach einer hinzugefügten und sofort entfernten Notiz beim erneuten Klick nicht nochmals aus', async () => {
  const world = await savedAgain('Titel', 'unverändert')
  const { id, api, confirm, original } = world
  const reopened = openWindow()
  expect(await reopened.restore(id)).toEqual(original)
  const arrive = delaySave(world)
  const extra = added('X')
  reopened.change(id, 2, extra)
  reopened.change(id, 2, { kind: 'remove', id: extra.entry.id })
  await saved()
  const done = reopened.commit(id)
  await vi.advanceTimersByTimeAsync(0)
  expect(api.workContexts.update).toHaveBeenCalledOnce()
  expect(await confirm({ id, base: 2, operationId: crypto.randomUUID(), title: 'S', changes: [] })).toMatchObject({
    value: { title: 'S', revision: 3 }
  })
  await arrive()
  expect(await done).toMatchObject({ title: 'S', revision: 3, entries: [], conflicts: [] })
  expect(await api.workContexts.read({ id })).toMatchObject({ value: { title: 'S', revision: 3, conflicts: [] } })
  expect(await openWindow().loadStored(id)).toEqual([])
})
