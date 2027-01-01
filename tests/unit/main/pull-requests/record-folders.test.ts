/** Akten gelten, bis ihr Ordner sich meldet (performance/18): Ohne Änderung sieht ein erneuter Abruf nicht nach. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { IDLE_MS, watchRecordFolders } from '@src/main/pull-requests/record-folders'
import { recordMemory } from '@src/main/pull-requests/record-memory'
import { absolutePath, entryPath } from '@src/shared/brands'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'
import { recorded } from '@tests/support/pull-request-records'

const root = absolutePath('/shop')
const folder = entryPath('.minimap/pull-requests')
const at = entryPath('.minimap/pull-requests/pr-a.md')
const text = (title: string) => recorded('pr-a', { title }).file[at]!

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function setup(given: Record<string, string> = { [at]: text('Alt') }) {
  const files = memoryFiles(given)
  const list = vi.spyOn(files, 'list')
  const watcher = fakeFileWatcher()
  const folders = watchRecordFolders(watcher, Date.now)
  const memory = recordMemory(files, folders, Date.now)
  const titles = async () => {
    const found = await memory.held.read(root, folder)
    return 'reason' in found ? found.reason : found.map(({ item }) => item.title)
  }
  /** Bis der Wächter bereit ist und danach einmal gelesen wurde. */
  const settled = async () => {
    await titles()
    await titles()
    list.mockClear()
  }
  const watch = () => watcher.at(`${root}/${folder}`)
  return { files, list, watcher, folders, memory, titles, settled, watch }
}

it('ohne Meldung liest es den Ordner nicht noch einmal, nach einer sofort', async () => {
  const { files, list, titles, settled, watch } = setup()
  await settled()
  for (let i = 0; i < 5; i++) expect(await titles()).toEqual(['Alt'])
  expect(list).not.toHaveBeenCalled()
  await files.update(root, at, () => text('Neu'))
  watch()!.touch('pr-a.md')
  expect(await titles()).toEqual(['Neu'])
  expect(await titles()).toEqual(['Neu'])
  expect(list).toHaveBeenCalledTimes(1)
})

it('geschieht während des Lesens etwas, gilt das Gelesene beim nächsten Mal nicht', async () => {
  const { list, titles, settled, watch } = setup()
  await settled()
  watch()!.touch()
  const reading = titles()
  await Promise.resolve()
  watch()!.touch()
  await reading
  await titles()
  expect(list).toHaveBeenCalledTimes(2)
})

it('geht eine Meldung verloren, stimmt der Stand nach einer Minute wieder', async () => {
  const { files, titles, settled } = setup()
  await settled()
  await files.update(root, at, () => text('Neu'))
  expect(await titles()).toEqual(['Alt'])
  vi.advanceTimersByTime(60_000)
  expect(await titles()).toEqual(['Neu'])
})

it('nach einem Fehler des Wächters sieht jeder Abruf nach, bis er wieder beobachtet', async () => {
  const { list, titles, settled, watch } = setup()
  await settled()
  watch()!.emit({ kind: 'error', message: 'weg' })
  watch()!.touch()
  await titles()
  await titles()
  expect(list).toHaveBeenCalledTimes(2)
  watch()!.rescan()
  await titles()
  await titles()
  expect(list).toHaveBeenCalledTimes(3)
})

it('schrieb Minimap selbst, wartet niemand auf die Meldung, auch nicht, wer schon liest', async () => {
  const { files, memory, titles, settled, watch } = setup()
  await settled()
  await files.update(root, at, () => text('Neu'))
  memory.forget()
  expect(await titles()).toEqual(['Neu'])
  watch()!.touch()
  const reading = titles()
  await Promise.resolve()
  memory.forget()
  await reading
  await files.update(root, at, () => text('Neuer'))
  expect(await titles()).toEqual(['Neuer'])
})

it('einen Ordner, den es nicht gibt, beobachtet es nicht', async () => {
  const { titles, watcher } = setup({ 'README.md': '' })
  expect(await titles()).toBe('missing')
  expect(watcher.watches).toEqual([])
})

it('jeder Ordner hängt an seiner eigenen Wurzel, und der Wächter endet, wenn niemand mehr fragt', async () => {
  const { titles, settled, watcher, watch, folders } = setup()
  await settled()
  expect(watcher.anchored).toEqual([`${root}/${folder}`])
  vi.advanceTimersByTime(IDLE_MS - 1)
  await titles()
  vi.advanceTimersByTime(1)
  expect(watch()).toBeDefined()
  vi.advanceTimersByTime(IDLE_MS)
  expect(watch()).toBeUndefined()
  expect(watcher.anchored).toEqual([])
  expect(await titles()).toEqual(['Alt'])
  expect(watch()).toBeDefined()
  folders.dispose()
  expect(watch()).toBeUndefined()
})

it('verschwindet der Ordner, endet sein Wächter', async () => {
  const { files, titles, settled, watch } = setup()
  await settled()
  vi.spyOn(files, 'list').mockResolvedValue({ reason: 'missing' })
  watch()!.touch()
  expect(await titles()).toBe('missing')
  expect(watch()).toBeUndefined()
})

it('änderte sich etwas ohne Meldung, hängt der Wächter neu an', async () => {
  const { files, titles, settled, watch } = setup()
  await settled()
  const before = watch()
  vi.advanceTimersByTime(60_000)
  await titles()
  expect(watch()).toBe(before)
  await files.update(root, at, () => text('Neu'))
  vi.advanceTimersByTime(60_000)
  expect(await titles()).toEqual(['Neu'])
  expect(watch()).not.toBe(before)
  await titles()
  await files.update(root, at, () => text('Neuer'))
  watch()!.touch('pr-a.md')
  expect(await titles()).toEqual(['Neuer'])
})

it('ein Lesen, das beim Abschalten noch läuft, beobachtet danach nichts', async () => {
  const { titles, folders, watcher, watch } = setup()
  const reading = titles()
  folders.dispose()
  await reading
  expect(watch()).toBeUndefined()
  expect(watcher.anchored).toEqual([])
})
