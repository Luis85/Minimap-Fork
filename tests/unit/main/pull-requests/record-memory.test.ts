// Unveränderte Datensätze werden nicht erneut gelesen, und wer zugleich fragt, wartet auf dasselbe (remote-control/213).
import { expect, it, vi } from 'vitest'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/shop')
const folder = entryPath('.minimap/pull-requests')
const text = (id: string, title = id) =>
  writeRecord(newRecord(id, { title, description: '', branch: id, base: 'main', tickets: [], contextId: 'a' }))
const at = (id: string) => entryPath(`.minimap/pull-requests/${id}.md`)

function setup() {
  const files = memoryFiles({ [at('pr-a')]: text('pr-a'), [at('pr-b')]: text('pr-b') })
  const readText = vi.spyOn(files, 'readText')
  const memory = recordMemory(files)
  const titles = async () => {
    const found = await memory.read(root, folder)
    memory.tidy()
    return 'reason' in found ? found.reason : found.map(({ item, version }) => (version ? item.title : undefined))
  }
  return { files, readText, memory, titles }
}

it('liest Unverändertes nicht noch einmal, und Geändertes steht in der nächsten Antwort', async () => {
  const { files, readText, titles } = setup()
  expect(await titles()).toEqual(['pr-a', 'pr-b'])
  expect(await titles()).toEqual(['pr-a', 'pr-b'])
  expect(readText).toHaveBeenCalledTimes(2)
  await files.update(root, at('pr-b'), () => text('pr-b', 'Neu'))
  readText.mockClear()
  expect(await titles()).toEqual(['pr-a', 'Neu'])
  expect(readText.mock.calls.every(([, path]) => path === at('pr-b'))).toBe(true)
  await files.remove(root, at('pr-a'))
  expect(await titles()).toEqual(['Neu'])
})

it('gibt jedem eine eigene Kopie', async () => {
  const { memory } = setup()
  const first = await memory.read(root, folder)
  if (!('reason' in first)) first[0]!.item.title = 'verändert'
  expect(await memory.read(root, folder)).toMatchObject([{ item: { title: 'pr-a' } }, { item: { title: 'pr-b' } }])
})

it('nennt, was sich nicht lesen lässt, und versucht es beim nächsten Mal wieder', async () => {
  const { files, readText, titles } = setup()
  readText.mockResolvedValueOnce({ reason: 'failed' })
  expect(await titles()).toEqual([undefined, 'pr-b'])
  expect(await titles()).toEqual(['pr-a', 'pr-b'])
  await files.update(root, at('pr-a'), () => 'kein Datensatz')
  expect(await titles()).toEqual([undefined, 'pr-b'])
})

it('liest für zwei, die zugleich fragen, jede Akte nur einmal, und gibt jedem eine eigene Kopie', async () => {
  const { readText, memory } = setup()
  const [one, two] = await Promise.all([memory.read(root, folder), memory.read(root, folder)])
  expect(readText).toHaveBeenCalledTimes(2)
  expect(two).toEqual(one)
  if ('reason' in one || 'reason' in two) throw new Error('nicht gelesen')
  expect(two[0]!.item).not.toBe(one[0]!.item)
})
