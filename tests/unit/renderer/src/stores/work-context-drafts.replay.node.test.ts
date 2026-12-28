/** Verlorene Antwort und fremde Folgeänderung am selben Arbeitsstand (native-agent-sessions/121). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useWorkContextConflictsStore } from '@src/renderer/src/stores/work-context-conflicts'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { deferred } from '@tests/support/deferred'
import { added, close, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function delayFirst({ api, confirm }: Pick<Awaited<ReturnType<typeof twoWindows>>, 'api' | 'confirm'>) {
  const late = deferred<void>()
  api.answer(contract.workContexts.update, async (request) => {
    api.answer(contract.workContexts.update, confirm)
    const reply = await confirm(request)
    await late.promise
    return reply
  })
  return late
}

/** Das zweite Fenster sichert in derselben Zeile weiter, bevor das erste seine Fassung bestätigt. */
async function otherRow(written: boolean, lostStamp = false) {
  const world = await twoWindows()
  const { first, second, id, api, confirm } = world
  if (lostStamp)
    api.answer(contract.workContexts.saveDraft, async (request) => {
      expect(await world.save(request)).toHaveProperty('value')
      return { reason: 'storage' }
    })
  first.rename(id, 1, 'A')
  await saved()
  api.answer(contract.workContexts.saveDraft, world.save)
  const original = first.drafts[id]!
  expect(await second.restore(id)).toMatchObject({ id: original.id, title: 'A' })
  second.rename(id, 1, 'B')
  await saved()
  await saved()
  api.answer(contract.workContexts.update, async (request) => {
    if (written) expect(await confirm(request)).toMatchObject({ value: { title: 'A', revision: 2 } })
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  api.answer(contract.workContexts.update, confirm)
  return { ...world, original }
}

it.each(['S', 'F'])('die belegte Zeile macht aus dem bestätigten A keinen neuen Vorgang gegen %s', async (title) => {
  const { id, first, api, confirm, original } = await otherRow(true)
  expect(await confirm({ id, operationId: crypto.randomUUID(), base: 2, title, changes: [] })).toMatchObject({
    value: { title, revision: 3 }
  })
  const reopened = openWindow()
  expect(await reopened.restore(id)).toMatchObject({ id: original.id, title: 'B' })
  expect(await reopened.loadStored(id)).toHaveLength(1)
  expect(first.drafts[id]).toMatchObject({ id: original.id, operationId: original.operationId, title: 'A' })
  expect(await first.commit(id)).toMatchObject({ title, revision: 3, conflicts: [] })
  expect(vi.mocked(api.workContexts.update).mock.calls.at(-1)?.[0].operationId).toBe(original.operationId)
  expect(await reopened.loadStored(id)).toMatchObject([{ id: original.id, title: 'B' }])
})

it.each([true, false])('verlorene Antwort auf das erste Sichern, Bestätigung geschrieben: %s', async (written) => {
  const { id, first, confirm, original } = await otherRow(written, true)
  const reopened = openWindow()
  if (written) {
    expect(await confirm({ id, operationId: crypto.randomUUID(), base: 2, title: 'S', changes: [] })).toMatchObject({
      value: { title: 'S', revision: 3 }
    })
    expect(await reopened.loadStored(id)).toMatchObject([{ id: original.id, title: 'B' }])
    expect(first.drafts[id]?.operationId).toBe(original.operationId)
    expect(await first.commit(id)).toMatchObject({ title: 'S', revision: 3, conflicts: [] })
  } else {
    expect(await reopened.loadStored(id)).toHaveLength(2)
    expect(first.drafts[id]?.operationId).not.toBe(original.operationId)
    expect(await first.commit(id)).toMatchObject({ title: 'A', revision: 2 })
  }
  expect(await reopened.loadStored(id)).toMatchObject([{ id: original.id, title: 'B' }])
})

it('die identische Zeile nach zwei verlorenen Antworten verschwindet beim Abgleich', async () => {
  const { first, id, api, save, confirm } = await twoWindows()
  api.answer(contract.workContexts.saveDraft, async (request) => {
    api.answer(contract.workContexts.saveDraft, save)
    expect(await save(request)).toHaveProperty('value')
    return { reason: 'storage' }
  })
  first.rename(id, 1, 'A')
  await saved()
  expect(first.unsaved).toContain(id)
  api.answer(contract.workContexts.update, async (request) => {
    api.answer(contract.workContexts.update, confirm)
    expect(await confirm(request)).toMatchObject({ value: { title: 'A', revision: 2 } })
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  expect(first.needsReconciliation(id)).toBe(false)
  expect(first.unsaved).not.toContain(id)
  const rows = await first.loadStored(id)
  expect(rows).toMatchObject([{ title: 'A' }])
  expect(await first.commit(id)).toMatchObject({ title: 'A', revision: 2 })
  expect(vi.mocked(api.workContexts.update).mock.calls.at(-1)?.[0].draftSaved).toBe(rows?.[0]?.saved)
  expect(await first.loadStored(id)).toEqual([])
})

it('der späte Abgleich von A vergisst nicht den übernommenen Sicherungsstand von B', async () => {
  const world = await otherRow(true)
  const { first, original, id } = world
  expect(first.needsReconciliation(id)).toBe(true)
  expect(first.storedDrafts[id]).toMatchObject([{ id: original.id, title: 'B' }])
  const late = delayFirst(world)
  const replay = first.commit(id)
  await vi.advanceTimersByTimeAsync(0)
  expect(await first.adopt(id, original.id)).toBe(true)
  expect(first.needsReconciliation(id)).toBe(false)
  expect(first.drafts[id]?.title).toBe('B')
  late.resolve()
  await replay
  expect(first.drafts[id]?.title).toBe('B')
  expect(await first.discard(id)).toBe(true)
  expect(await first.loadStored(id)).toEqual([])
})

it('die verspätete Sicherungsantwort zu A ändert den Status der nächsten Eingabe nicht', async () => {
  const { first, second, id, api, confirm, save } = await twoWindows()
  first.rename(id, 1, 'A')
  await saved()
  await second.restore(id)
  second.rename(id, 1, 'B')
  await saved()
  const captured = deferred<void>()
  const release = deferred<void>()
  api.answer(contract.workContexts.update, async (request) => {
    expect(await confirm(request)).toMatchObject({ value: { title: 'A', revision: 2 } })
    return { reason: 'storage' }
  })
  api.answer(contract.workContexts.saveDraft, async (request) => {
    api.answer(contract.workContexts.saveDraft, save)
    const reply = await save(request)
    captured.resolve()
    await release.promise
    return reply
  })
  await first.commit(id)
  await captured.promise
  first.rename(id, 1, 'C')
  release.resolve()
  await vi.advanceTimersByTimeAsync(0)
  expect(first.needsReconciliation(id)).toBe(false)
  expect(first.unsaved).toContain(id)
  await saved()
  expect(first.drafts[id]?.title).toBe('C')
  expect(first.unsaved).not.toContain(id)
  expect((await first.loadStored(id))?.map(({ title }) => title).sort()).toEqual(['B', 'C'])
})

it('bei Fehler vor der Bestätigung wird A neben B als eigener Entwurf gesichert', async () => {
  const { id, first, original } = await otherRow(false)
  const reopened = openWindow()
  expect(await reopened.restore(id)).toMatchObject({ title: 'A' })
  expect(first.drafts[id]?.id).not.toBe(original.id)
  expect(first.drafts[id]?.operationId).not.toBe(original.operationId)
  expect(await reopened.loadStored(id)).toHaveLength(2)
  expect(await reopened.commit(id)).toMatchObject({ title: 'A', revision: 2, conflicts: [] })
  expect(await reopened.loadStored(id)).toMatchObject([{ id: original.id, title: 'B' }])
})

it.each(['verworfen', 'weitergeschrieben'])(
  'nach Neustart und Schließen entsteht kein zweites A, wenn die Zeile inzwischen %s wurde',
  async (decision) => {
    const { id, api, first, confirm } = await twoWindows()
    first.rename(id, 1, 'A')
    await saved()
    const original = first.drafts[id]!
    api.answer(contract.workContexts.update, async (request) => {
      expect(await confirm(request)).toMatchObject({ value: { title: 'A', revision: 2 } })
      return { reason: 'storage' }
    })
    expect(await first.commit(id)).toBeUndefined()
    await saved()
    api.answer(contract.workContexts.update, confirm)
    expect(await confirm({ id, operationId: crypto.randomUUID(), base: 2, title: 'S', changes: [] })).toMatchObject({
      value: { title: 'S', revision: 3 }
    })
    const left = openWindow()
    const right = openWindow()
    for (const side of [left, right])
      expect(await side.restore(id)).toMatchObject({ id: original.id, operationId: original.operationId, title: 'A' })
    if (decision === 'verworfen') expect(await right.discard(id)).toBe(true)
    else {
      right.rename(id, 1, 'B')
      await saved()
    }
    await close(left)
    const reopened = openWindow()
    const stored = await reopened.loadStored(id)
    if (decision === 'verworfen') expect(stored).toEqual([])
    else expect(stored).toMatchObject([{ id: original.id, title: 'B' }])
    expect(await api.workContexts.read({ id })).toMatchObject({ value: { title: 'S', revision: 3 } })
  }
)

/** Fenster eins legt den Eintrag an, SQLite bestätigt ihn. Nur die Antwort geht verloren.
 * Fenster zwei hat die Änderung gesehen und bearbeitet Titel und Eintrag. */
async function lost(saveBefore = false) {
  const world = await twoWindows()
  const { id, api, first, second, confirm } = world
  const note = added('Erste Fassung')
  const edit = (text: string) => ({ kind: 'edit', id: note.entry.id, text }) as const
  first.change(id, 1, note)
  first.rename(id, 1, 'Erster Titel')
  if (saveBefore) expect(await first.persist(id)).toBe(true)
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

it('der Abgleich überholt die erste Antwort, ohne fremden Text, Titel oder Listeneintrag zurückzusetzen', async () => {
  const { id, api, second: mine, first: other, confirm, entries } = await twoWindows()
  const contexts = useWorkContextsStore()
  const note = added('A')
  const edit = (text: string) => ({ kind: 'edit', id: note.entry.id, text }) as const
  const late = delayFirst({ api, confirm })
  mine.change(id, 1, note)
  mine.rename(id, 1, 'A')
  const original = mine.commit(id)
  await vi.advanceTimersByTimeAsync(0)
  other.change(id, 2, edit('F'))
  other.rename(id, 2, 'F')
  expect(await other.commit(id)).toMatchObject({ revision: 3 })
  mine.change(id, 1, edit('K'))
  mine.rename(id, 1, 'K')
  const result = await mine.commit(id)
  late.resolve()
  await original
  expect(result?.conflicts.map(({ proposal }) => proposal)).toEqual([
    { kind: 'edit', text: 'K' },
    { kind: 'rename', title: 'K' }
  ])
  expect(await entries()).toEqual(['F'])
  expect(contexts.current).toMatchObject({ title: 'F', revision: 4 })
  expect(contexts.contexts[0]).toMatchObject({ title: 'F', revision: 4 })
})

it('eine überholte Bestätigung holt nach dem Wechsel weder den alten Editor noch den alten Titel zurück', async () => {
  const { id, api, second: mine, first: other, confirm } = await twoWindows()
  const contexts = useWorkContextsStore()
  await contexts.open(id)
  const late = delayFirst({ api, confirm })
  mine.rename(id, 1, 'A')
  const original = mine.commit(id)
  await vi.advanceTimersByTimeAsync(0)
  other.rename(id, 2, 'F')
  await other.commit(id)
  mine.rename(id, 1, 'B')
  const result = await mine.commit(id)
  expect(result).toMatchObject({ title: 'F', revision: 4 })
  const next = { ...result!, id: crypto.randomUUID(), title: 'Anderer Stand', revision: 1, conflicts: [] }
  api.answer(contract.workContexts.read, () => ({ value: next }))
  await contexts.open(next.id)
  late.resolve()
  await original
  expect(contexts.current).toEqual(next)
  expect(contexts.contexts.find((entry) => entry.id === id)).toMatchObject({ title: 'F', revision: 4 })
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

it('auch nach der ersten Sicherung und Wiederöffnung gleicht der Klick denselben Vorgang ab', async () => {
  const { first, id, api, entries } = await lost(true)
  const original = vi.mocked(api.workContexts.update).mock.calls[0]![0]
  expect(original.draftSaved).toBeDefined()
  expect(first.drafts[id]?.id).toBe(original.draftId)
  const reopened = openWindow()
  expect(await reopened.restore(id)).toMatchObject({ id: original.draftId, operationId: original.operationId })
  expect(await reopened.commit(id)).toMatchObject({ title: 'Fremder Titel', revision: 3, conflicts: [] })
  const calls = vi.mocked(api.workContexts.update).mock.calls
  expect(calls).toHaveLength(3)
  expect(calls[2]![0].operationId).toBe(original.operationId)
  expect(calls[2]![0].draftSaved).toBeGreaterThan(original.draftSaved!)
  expect(await entries()).toEqual(['Fremde Fassung'])
  expect(await reopened.loadStored(id)).toEqual([])
})

it('eine fremde Entscheidung gegen den ersten Vorschlag bleibt auch nach dem Abgleich wirksam', async () => {
  const { id, api, first, second, confirm, entries } = await twoWindows()
  const note = added('Anfang')
  first.change(id, 1, note)
  await first.commit(id)
  const edit = (text: string) => ({ kind: 'edit', id: note.entry.id, text }) as const
  first.change(id, 2, edit('A'))
  first.rename(id, 2, 'A')
  second.change(id, 2, edit('F'))
  second.rename(id, 2, 'F')
  await second.commit(id)
  let resolve: string[] = []
  api.answer(contract.workContexts.update, async (request) => {
    const reply = await confirm(request)
    if ('value' in reply) resolve = reply.value.conflicts.map(({ id }) => id)
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  expect(resolve).toHaveLength(2)
  expect(await confirm({ id, operationId: crypto.randomUUID(), base: 4, changes: [], resolve })).toMatchObject({
    value: { title: 'F', revision: 5, conflicts: [] }
  })
  api.answer(contract.workContexts.update, confirm)
  first.change(id, 5, edit('B'))
  first.rename(id, 5, 'B')
  const result = await first.commit(id)
  expect(result).toMatchObject({ title: 'F', revision: 6 })
  expect(result?.conflicts.map(({ proposal }) => proposal)).toEqual([
    { kind: 'edit', text: 'B' },
    { kind: 'rename', title: 'B' }
  ])
  expect(await entries()).toEqual(['F'])
})

it('auch eine erneut gesendete Konfliktentscheidung trägt keine Vorgangsdaten in die Liste ein', async () => {
  const { id, api, first, second, confirm } = await twoWindows()
  first.rename(id, 1, 'F')
  await first.commit(id)
  second.rename(id, 1, 'A')
  const seen = (await second.commit(id))!
  const conflict = seen.conflicts[0]!
  const contexts = useWorkContextsStore()
  const conflicts = useWorkContextConflictsStore()
  api.answer(contract.workContexts.history, () => ({ value: [] }))
  api.answer(contract.workContexts.revision, () => ({ reason: 'storage' }))
  await conflicts.compare(seen)
  api.answer(contract.workContexts.update, async (request) => {
    await confirm(request)
    return { reason: 'storage' }
  })
  expect(await conflicts.decide(seen, conflict, 'keep')).toBe('failed')
  api.answer(contract.workContexts.update, confirm)
  first.rename(id, 4, 'Neu')
  await first.commit(id)
  expect(await conflicts.decide(seen, conflict, 'keep')).toBe('done')
  for (const shown of [contexts.current, contexts.contexts[0]]) {
    expect(shown).toMatchObject({ title: 'Neu', revision: 5 })
    expect(shown).not.toHaveProperty('operationRevision')
    expect(shown).not.toHaveProperty('operationConflicts')
  }
})
