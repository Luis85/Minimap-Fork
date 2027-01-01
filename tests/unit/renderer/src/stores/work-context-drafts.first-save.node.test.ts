/** Die erste Sicherung ist dem Fenster unbekannt, die Bestätigung desselben Vorgangs ebenfalls (121). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { added, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** Fenster eins erhält weder die Sicherungsantwort noch die Bestätigungsantwort. Dazwischen sichert Fenster zwei. */
async function savedAgain(field: string, viaOther: boolean) {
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
  const initial = second.storedDrafts[id]![0]!
  async function write(text: string) {
    if (field === 'Titel') second.rename(id, 1, text)
    else second.change(id, 1, { kind: 'edit', id: note.entry.id, text })
    expect(await second.persist(id)).toBe(true)
    return (await second.loadStored(id))![0]!
  }
  const middle = viaOther ? await write('F') : initial
  const latest = await write('A')
  if (viaOther) {
    expect(middle.saved).toBeGreaterThan(initial.saved)
    expect(latest.saved).toBeGreaterThan(middle.saved)
    expect(latest).toEqual({ ...initial, saved: latest.saved })
  } else expect(latest).toEqual(initial)
  api.answer(contract.workContexts.update, async (request) => {
    api.answer(contract.workContexts.update, confirm)
    await confirm(request)
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  expect(vi.mocked(api.workContexts.update).mock.calls[0]![0].draftSaved).toBeUndefined()
  expect(await api.workContexts.read({ id })).toMatchObject({ value: { revision: 2 } })
  expect(await first.loadStored(id)).toEqual([latest])
  return { first, id, api, original, latest }
}

for (const field of ['Titel', 'Eintrag']) {
  it.each(['Bestätigen', 'Verwerfen'])(
    `${field} nach zwei verlorenen Antworten: %s schützt das fremde A`,
    async (action) => {
      const { first, id, api, original, latest } = await savedAgain(field, true)
      if (action === 'Bestätigen') {
        expect(await first.commit(id)).toMatchObject({ revision: 2, conflicts: [] })
        expect(api.workContexts.update).toHaveBeenCalledTimes(2)
        expect(vi.mocked(api.workContexts.update).mock.calls[1]![0].operationId).toBe(original.operationId)
      } else {
        expect(await first.discard(id)).toBe(false)
        expect(first.newer).toContain(original.id)
      }
      expect(await openWindow().loadStored(id)).toEqual([latest])
    }
  )

  it(`${field} nach zwei verlorenen Antworten: gleiches A bleibt ein Vorgang`, async () => {
    const { first, id, api, original, latest } = await savedAgain(field, false)
    expect(await first.commit(id)).toMatchObject({ revision: 2, conflicts: [] })
    expect(api.workContexts.update).toHaveBeenCalledTimes(2)
    expect(vi.mocked(api.workContexts.update).mock.calls[1]![0]).toMatchObject({
      operationId: original.operationId,
      draftSaved: latest.saved
    })
    expect(await openWindow().loadStored(id)).toEqual([])
  })
}

it('der Abgleich eines alten Entwurfs ohne Titelbasis lässt fremden Text mit derselben Vorgangs-ID stehen', async () => {
  const { first, id, api, save, confirm, adopt } = await twoWindows()
  const draft = { id: crypto.randomUUID(), operationId: crypto.randomUUID(), base: 1, title: 'A', changes: [] }
  expect(await save({ id, draft })).toHaveProperty('value')
  expect(await confirm({ ...draft, id, draftId: draft.id })).toMatchObject({ value: { revision: 2 } })
  await adopt(first)
  expect(first.drafts[id]).toEqual(draft)
  first.rename(id, 1, 'A')
  expect(first.drafts[id]).toEqual({ ...draft, titleBase: draft.base })
  const known = first.storedDrafts[id]![0]!.saved
  expect(await save({ id, draft: { ...draft, known, title: 'F' } })).toHaveProperty('value')
  expect(await first.commit(id)).toMatchObject({ title: 'A', revision: 2 })
  expect(api.workContexts.update).toHaveBeenCalledOnce()
  expect(await openWindow().loadStored(id)).toMatchObject([{ ...draft, title: 'F' }])
})
