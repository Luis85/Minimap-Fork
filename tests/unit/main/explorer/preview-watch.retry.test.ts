/** Eine vorübergehende Lesesperre ändert weder den Stempel noch unbedingt das Schreibrecht. */
import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { watchPreview } from '@src/main/explorer/preview-watch'
import type { PreviewRead } from '@src/main/explorer/preview'
import { memoryFiles } from '@tests/fakes/memory-files'
import { deferred } from '@tests/support/deferred'

const root = absolutePath('/projekt')
const path = entryPath('probe.txt')
const failed = { reason: 'failed' } as const
const missing = { reason: 'missing' } as const
const unreadable = { kind: 'unavailable', reason: 'unreadable' }
let close: (() => void) | undefined

function preview() {
  vi.useFakeTimers()
  const disk = memoryFiles({ [path]: 'alt' })
  const stat = vi.fn(disk.stat)
  const readBytes = vi.fn(disk.readBytes)
  const writing = vi.fn(() => ({ busy: false, stamp: 0 }))
  const shown: PreviewRead[] = []
  function start() {
    close = watchPreview({ ...disk, stat, readBytes, writing }, root, path, (value) => shown.push(value), {
      error: vi.fn()
    })
  }
  return { disk, stat, readBytes, writing, shown, start }
}

afterEach(() => {
  close?.()
  vi.useRealTimers()
})

it('meldet einen fehlenden Pfad trotz kurzer Lesesperre und erkennt die Wiederanlage mit gleichnamigem Stempel', async () => {
  const { stat, readBytes, shown, start } = preview()
  start()
  await vi.advanceTimersByTimeAsync(0)
  stat.mockResolvedValue(missing)
  readBytes.mockResolvedValueOnce(failed).mockResolvedValue(missing)
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown.slice(1)).toEqual([{ kind: 'unavailable', reason: 'missing' }])

  // Stempel sind undurchsichtig. Auch der Text „missing“ kann zu einer vorhandenen Datei gehören.
  stat.mockResolvedValue({ kind: 'file', identity: 'neu', stamp: 'missing', writable: true, executable: false })
  readBytes.mockReset()
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toMatchObject({ text: 'alt' })
})

it('holt nach kurzer Lesesperre den Text auch bei unverändertem Stempel nach', async () => {
  const { readBytes, shown, start } = preview()
  readBytes.mockResolvedValueOnce(failed)
  start()
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toMatchObject({ text: 'alt' })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(readBytes).toHaveBeenCalledTimes(2)
})

it('kommt bei langer Lesesperre zur Ruhe und meldet das Ende der Sperre ohne Dateiveränderung', async () => {
  const { stat, readBytes, shown, start } = preview()
  readBytes.mockResolvedValue(failed)
  start()
  await vi.advanceTimersByTimeAsync(60_000 - 1)
  expect(shown).toEqual([unreadable])
  expect(stat).toHaveBeenCalledTimes(50)
  expect(readBytes.mock.calls.length).toBeLessThanOrEqual(8)
  readBytes.mockClear()
  stat.mockClear()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown).toEqual([unreadable])
  expect(stat).toHaveBeenCalledTimes(30)
  expect(readBytes.mock.calls.length).toBeLessThanOrEqual(1)

  readBytes.mockReset()
  await vi.advanceTimersByTimeAsync(62_000)
  expect(shown.slice(1)).toEqual([expect.objectContaining({ text: 'alt' })])
})

it('verwirft ein Nachlesen während eines eigenen Schreibens und versucht es erneut', async () => {
  const { readBytes, writing, shown, start } = preview()
  let stamp = 0
  writing.mockImplementation(() => ({ busy: false, stamp }))
  readBytes.mockResolvedValueOnce(failed).mockImplementationOnce(async () => {
    stamp++
    return { data: new TextEncoder().encode('halb'), size: 4 }
  })
  start()
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown.at(-1)).toMatchObject({ text: 'alt' })
  expect(shown).not.toContainEqual(expect.objectContaining({ text: 'halb' }))
})

it('meldet ein laufendes Nachlesen nach der Abmeldung nicht mehr', async () => {
  const { readBytes, shown, start } = preview()
  const wait = deferred<{ data: Uint8Array; size: number }>()
  readBytes.mockResolvedValueOnce(failed).mockReturnValueOnce(wait.promise)
  start()
  await vi.advanceTimersByTimeAsync(500)
  expect(readBytes).toHaveBeenCalledTimes(2)
  close?.()
  const count = shown.length
  wait.resolve({ data: new TextEncoder().encode('alt'), size: 3 })
  await vi.advanceTimersByTimeAsync(120_000)
  expect(shown).toHaveLength(count)
  expect(readBytes).toHaveBeenCalledTimes(2)
})

it('liest noch einmal, wenn die Datei beim ersten Nachlesen kurz fehlt und der Stempel bleibt', async () => {
  const { readBytes, shown, start } = preview()
  readBytes.mockResolvedValueOnce(failed).mockResolvedValueOnce(missing)
  start()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown).toEqual([unreadable, expect.objectContaining({ text: 'alt' })])
  expect(readBytes).toHaveBeenCalledTimes(3)
})

it.each(['beim Öffnen', 'zweimal nach einer Sperre'])(
  'prüft einen Widerspruch zwischen Dateistand und fehlendem Inhalt weiter (%s)',
  async (when) => {
    const { readBytes, shown, start } = preview()
    const first = when === 'beim Öffnen'
    if (!first) readBytes.mockResolvedValueOnce(failed).mockResolvedValueOnce(missing)
    readBytes.mockResolvedValueOnce(missing)
    start()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(shown).toEqual([
      first ? { kind: 'unavailable', reason: 'missing' } : unreadable,
      expect.objectContaining({ text: 'alt' })
    ])
    expect(readBytes).toHaveBeenCalledTimes(first ? 2 : 4)
  }
)

it('fragt bei dauerhaft gegensätzlichen Antworten seltener nach und meldet das Fehlen nur einmal', async () => {
  const { readBytes, shown, start } = preview()
  readBytes.mockResolvedValue(missing)
  start()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown).toEqual([{ kind: 'unavailable', reason: 'missing' }])
  expect(readBytes.mock.calls.length).toBeLessThanOrEqual(8)
  readBytes.mockReset()
  await vi.advanceTimersByTimeAsync(62_000)
  expect(shown.slice(1)).toEqual([expect.objectContaining({ text: 'alt' })])
})

it('meldet eine anhaltende Lesesperre auch bei geänderten Schreibrechten nur einmal', async () => {
  const { stat, readBytes, shown, start } = preview()
  const file = { kind: 'file', identity: 'bleibt', executable: false } as const
  stat.mockResolvedValue({ ...file, stamp: '000', writable: false })
  readBytes.mockResolvedValue(failed)
  start()
  await vi.advanceTimersByTimeAsync(2_000)
  stat.mockResolvedValue({ ...file, stamp: '200', writable: true })
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown).toEqual([unreadable])

  readBytes.mockReset()
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown.at(-1)).toMatchObject({ text: 'alt' })
})
