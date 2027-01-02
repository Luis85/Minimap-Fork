/** native-agent-sessions/125: Zwei neue Fenster bearbeiten dieselbe Sicherung nach verlorener Bestätigung. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useWorkContextConflictsStore } from '@src/renderer/src/stores/work-context-conflicts'
import { added, openWindow, saved, twoWindows } from './work-context-drafts.windows.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

async function restored(variant = '') {
  const title = variant === 'Randzeichen' ? '\tA\u00a0' : 'A'
  const { api, id, first, confirm } = await twoWindows()
  const read = () => api.workContexts.read({ id })
  expect(await read()).toMatchObject({ value: { title: 'S', revision: 1 } })
  first.rename(id, 1, title)
  await saved()
  const original = first.drafts[id]!
  if (variant === 'ohne eigene Revision')
    expect(await confirm({ id, base: 1, operationId: crypto.randomUUID(), changes: [], title: 'A' })).toMatchObject({
      value: { revision: 2, title: 'A' }
    })
  api.answer(contract.workContexts.update, async (request) => {
    api.answer(contract.workContexts.update, confirm)
    expect(await confirm(request)).toMatchObject({ value: { title: 'A', revision: 2 } })
    return { reason: 'storage' }
  })
  expect(await first.commit(id)).toBeUndefined()
  await saved()
  expect(await confirm({ id, base: 2, operationId: crypto.randomUUID(), changes: [], title: 'S' })).toMatchObject({
    value: { revision: 3, title: 'S', conflicts: [] }
  })

  const right = openWindow()
  const left = openWindow()
  for (const window of [left, right]) {
    expect(await window.restore(id)).toMatchObject({ id: original.id, operationId: original.operationId, title })
  }
  return { id, api, read, left, right, original }
}

async function reopened(variant = '') {
  const { id, api, read, left, right, original } = await restored(variant)
  right.rename(id, 3, 'B')
  await saved()
  const other = { id: original.id, title: 'B' }
  expect(await right.loadStored(id)).toMatchObject([other])
  if (variant === 'wiederholt') left.rename(id, 3, 'A')
  const note = added('X')
  left.change(id, 3, note)
  await saved()
  expect(left.drafts[id]?.id).not.toBe(original.id)
  expect(await left.loadStored(id)).toEqual(
    expect.arrayContaining([
      expect.objectContaining(other),
      expect.objectContaining({ id: left.drafts[id]!.id, changes: [note] })
    ])
  )
  return { id, api, read, left, note, other, right }
}

it.each([false, true])('bestätigt nur die neue Notiz (vorher entfernt: %s)', async (removed) => {
  const { id, read, left, note, other, right } = await reopened()
  if (removed) {
    left.change(id, 3, { kind: 'remove', id: note.entry.id })
    await saved()
  }
  await left.commit(id)
  expect(await read()).toMatchObject({
    value: {
      title: 'S',
      revision: removed ? 3 : 4,
      entries: removed ? [] : [{ id: note.entry.id, text: 'X' }],
      conflicts: []
    }
  })
  expect(await left.loadStored(id)).toMatchObject([other])
  expect(right.drafts[id]).toMatchObject(other)
})

it.each(['keep', 'other'] as const)(
  'entscheidet über die bewusste Titeländerung getrennt von X (%s)',
  async (choice) => {
    const { api, id, read, left, note, other, right } = await reopened()
    left.rename(id, 3, 'C')
    await saved()
    const seen = await left.commit(id)
    expect(seen).toMatchObject({ title: 'S', conflicts: [{ entryId: null, proposal: { kind: 'rename', title: 'C' } }] })
    const entries = [{ id: note.entry.id, text: 'X' }]
    expect(await read()).toMatchObject({ value: { title: 'S', entries, conflicts: seen!.conflicts } })
    const conflicts = useWorkContextConflictsStore()
    api.answer(contract.workContexts.history, () => ({ value: [] }))
    api.answer(contract.workContexts.revision, () => ({ reason: 'storage' }))
    await conflicts.compare(seen!)
    expect(await conflicts.decide(seen!, seen!.conflicts[0]!, choice)).toBe('done')
    expect(await read()).toMatchObject({ value: { title: choice === 'keep' ? 'S' : 'C', entries, conflicts: [] } })
    expect(await left.loadStored(id)).toMatchObject([other])
    expect(right.drafts[id]).toMatchObject(other)
  }
)

it.each(['Randzeichen', 'ohne eigene Revision'])(
  'beachtet die Bestätigung von A auch bei besonderer Eingabe (%s)',
  async (variant) => {
    const { id, read, left, note, other } = await reopened(variant)
    await left.commit(id)
    expect(await read()).toMatchObject({
      value: { title: 'S', revision: 4, entries: [{ id: note.entry.id, text: 'X' }], conflicts: [] }
    })
    expect(await left.loadStored(id)).toMatchObject([other])
  }
)

it.each([false, true])('fragt bei erneuter Eingabe von A nach (mit weiterer Notiz: %s)', async (withNote) => {
  const scenario = withNote ? await reopened('wiederholt') : await restored()
  const { id, read, left } = scenario
  if (!withNote) left.rename(id, 3, 'A')
  await saved()
  await left.commit(id)
  expect(await read()).toMatchObject({
    value: {
      title: 'S',
      entries: withNote ? [{ text: 'X' }] : [],
      conflicts: [{ entryId: null, proposal: { kind: 'rename', title: 'A' } }]
    }
  })
  expect(await left.loadStored(id)).toMatchObject('other' in scenario ? [scenario.other] : [])
})
