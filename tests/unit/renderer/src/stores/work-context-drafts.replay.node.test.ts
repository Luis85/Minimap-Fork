/** Verlorene Antwort und fremde Folgeänderung am selben Arbeitsstand (native-agent-sessions/121). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { added, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** Fenster eins legt den Eintrag an, SQLite bestätigt ihn. Nur die Antwort geht verloren.
 * Fenster zwei hat die Änderung gesehen und bearbeitet Titel und Eintrag. */
async function lost() {
  const world = await twoWindows()
  const { id, api, first, second, confirm } = world
  const note = added('Erste Fassung')
  const edit = (text: string) => ({ kind: 'edit', id: note.entry.id, text }) as const
  first.change(id, 1, note)
  first.rename(id, 1, 'Erster Titel')
  api.answer(contract.workContexts.update, async (request) => {
    expect(await confirm(request)).toMatchObject({ value: { revision: 2 } })
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  api.answer(contract.workContexts.update, confirm)
  second.change(id, 2, edit('Fremde Fassung'))
  second.rename(id, 2, 'Fremder Titel')
  expect(await second.commit(id)).toMatchObject({ revision: 3, title: 'Fremder Titel' })
  return { ...world, edit }
}

it('der nächste Klick bestätigt die eigene Folgeänderung als Konflikt mit der fremden Fassung', async () => {
  const { id, api, first, edit, entries } = await lost()
  first.change(id, 1, edit('Mein Vorschlag'))
  first.rename(id, 1, 'Mein Titel')
  const result = await first.commit(id)
  const [sent, , replay, next] = vi.mocked(api.workContexts.update).mock.calls.map(([request]) => request)
  expect(replay?.operationId).toBe(sent?.operationId)
  expect(next?.operationId).not.toBe(sent?.operationId)
  expect(next).toMatchObject({ base: 2, changes: [{ ...edit('Mein Vorschlag'), base: 2 }] })
  expect(result).toMatchObject({ title: 'Fremder Titel', revision: 4 })
  expect(result?.conflicts.map(({ proposal }) => proposal)).toEqual([
    { kind: 'edit', text: 'Mein Vorschlag' },
    { kind: 'rename', title: 'Mein Titel' }
  ])
  expect(await entries()).toEqual(['Fremde Fassung'])
  expect(first.drafts[id]).toBeUndefined()
})

it('nach erneutem Öffnen zeigt der Abgleich die heutige Fassung ohne die Vorgangsrevision', async () => {
  const { id, api, entries } = await lost()
  const reopened = openWindow()
  const contexts = useWorkContextsStore()
  expect(await reopened.restore(id)).toMatchObject({ title: 'Erster Titel' })
  const result = await reopened.commit(id)
  const calls = vi.mocked(api.workContexts.update).mock.calls
  expect(calls).toHaveLength(3)
  expect(calls[2]![0].operationId).toBe(calls[0]![0].operationId)
  expect(result).toMatchObject({ title: 'Fremder Titel', revision: 3, conflicts: [] })
  expect(result).not.toHaveProperty('operationRevision')
  expect(contexts.current).toEqual(result)
  expect(contexts.contexts[0]).toMatchObject({ title: 'Fremder Titel', revision: 3 })
  expect(contexts.contexts[0]).not.toHaveProperty('operationRevision')
  expect(await entries()).toEqual(['Fremde Fassung'])
  expect(await reopened.loadStored(id)).toEqual([])
})
