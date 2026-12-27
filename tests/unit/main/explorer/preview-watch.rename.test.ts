/** Sperren auf dem Weg zum neuen Namen einer Markdown-Datei. */
import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { watchPreview } from '@src/main/explorer/preview-watch'
import type { PreviewRead } from '@src/main/explorer/preview'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/projekt')
const path = entryPath('alt.md')
const target = entryPath('neu.md')
const failed = { reason: 'failed' } as const
const missing = { kind: 'unavailable', reason: 'missing' } as const
const moved = { ...missing, movedTo: target }
let close: (() => void) | undefined

afterEach(() => {
  close?.()
  vi.useRealTimers()
})

async function watch() {
  vi.useFakeTimers()
  const disk = memoryFiles({ [path]: 'Text' })
  const stat = vi.fn(disk.stat)
  const list = vi.fn(disk.list)
  const readBytes = vi.fn(disk.readBytes)
  const writing = vi.fn(() => ({ busy: false, stamp: 0 }))
  const shown: PreviewRead[] = []
  close = watchPreview({ ...disk, stat, list, readBytes, writing }, root, path, (value) => shown.push(value), {
    error: vi.fn()
  })
  await vi.advanceTimersByTimeAsync(0)
  expect(shown[0]).toMatchObject({ text: 'Text' })
  async function rename() {
    await disk.remove(root, path)
    await disk.createExclusive(root, target, new TextEncoder().encode('Text'))
    stat.mockImplementation(async (...args) => {
      const found = await disk.stat(...args)
      return args[1] === target && !('reason' in found) ? { ...found, identity: path } : found
    })
  }
  return { shown, stat, list, readBytes, writing, rename }
}

it.each(['Liste', 'Ziel'])('prüft nach einer Sperre die Umbenennung erneut (%s)', async (step) => {
  const { shown, stat, list, rename } = await watch()
  await rename()
  if (step === 'Liste') list.mockResolvedValueOnce(failed)
  else stat.mockResolvedValueOnce({ reason: 'missing' }).mockResolvedValueOnce(failed)
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toEqual(missing)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown.slice(1)).toEqual([missing, moved])
  expect(list).toHaveBeenCalledTimes(2)
})

it('erkennt die Umbenennung nach einem misslungenen stat bei gleichem Text', async () => {
  const { shown, stat, rename } = await watch()
  stat.mockResolvedValueOnce(failed)
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toMatchObject({ text: 'Text' })
  await rename()
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toEqual(moved)
})

it.each(['Lesen', 'Nachlesen'])('zeigt Markdown ohne bestätigtes Schreibrecht nur zum Lesen (%s)', async (step) => {
  const { shown, stat, readBytes } = await watch()
  stat.mockResolvedValue(failed)
  if (step === 'Nachlesen') readBytes.mockResolvedValueOnce(failed)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.at(-1)).toMatchObject({ text: 'Text', readOnly: true })
  stat.mockReset()
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).not.toHaveProperty('readOnly')
})

it('meldet bei anhaltender Sperre das Fehlen nur einmal und begrenzt die Suche', async () => {
  const { shown, stat, list, rename } = await watch()
  await rename()
  list.mockResolvedValue(failed)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(list.mock.calls.length).toBeLessThanOrEqual(8)
  list.mockClear()
  stat.mockClear()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(list).toHaveBeenCalledTimes(1)
  expect(stat).toHaveBeenCalledTimes(30)
  expect(shown.slice(1)).toEqual([missing])
  list.mockReset()
  await vi.advanceTimersByTimeAsync(62_000)
  expect(shown.at(-1)).toEqual(moved)
})

it('wartet bei eigenem Schreiben während der erneuten Suche auf ein gültiges Ergebnis', async () => {
  const { shown, list, writing, rename } = await watch()
  await rename()
  let stamp = 0
  writing.mockImplementation(() => ({ busy: false, stamp }))
  list.mockResolvedValueOnce(failed).mockImplementationOnce(async () => {
    stamp++
    return [{ name: target, kind: 'file' }]
  })
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.slice(1)).toEqual([missing])
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.at(-1)).toEqual(moved)
})

it('unterscheidet nach gescheitertem stat eine gleichlautende Ersatzdatei über deren Kennung', async () => {
  const { shown, stat, rename } = await watch()
  stat.mockResolvedValueOnce(failed).mockResolvedValueOnce({
    kind: 'file',
    identity: 'Ersatz',
    stamp: 'neu',
    writable: true,
    executable: false
  })
  await vi.advanceTimersByTimeAsync(500)
  await rename()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.at(-1)).toEqual(missing)
})

it('beendet die Suche nach vollständiger Liste ohne Treffer', async () => {
  const { shown, list, rename } = await watch()
  await rename()
  list.mockResolvedValueOnce(failed).mockResolvedValueOnce([])
  await vi.advanceTimersByTimeAsync(120_000)
  expect(list).toHaveBeenCalledTimes(2)
  expect(shown.slice(1)).toEqual([missing])
})

it('sendet nach Abmeldung beim erneuten Auflisten nichts mehr', async () => {
  const { shown, list, rename } = await watch()
  await rename()
  list.mockResolvedValueOnce(failed).mockImplementationOnce(async () => {
    close?.()
    return [{ name: target, kind: 'file' }]
  })
  await vi.advanceTimersByTimeAsync(120_000)
  expect(list).toHaveBeenCalledTimes(2)
  expect(shown.slice(1)).toEqual([missing])
})
