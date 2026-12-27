/** Sperren auf dem Weg zum neuen Namen einer Markdown-Datei. */
import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { watchPreview } from '@src/main/explorer/preview-watch'
import type { PreviewRead } from '@src/main/explorer/preview'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/projekt')
const path = entryPath('alt.md')
const target = entryPath('neu.md')
const other = entryPath('Ersatz.md')
const replacement = { kind: 'file', identity: other, stamp: 'g0', writable: true, executable: false } as const
const failed = { reason: 'failed' } as const
const missing = { kind: 'unavailable', reason: 'missing' } as const
const moved = { ...missing, movedTo: target }
let close: (() => void) | undefined

afterEach(() => {
  close?.()
  vi.useRealTimers()
})

async function watch(generation?: string) {
  vi.useFakeTimers()
  const disk = memoryFiles({ [path]: 'Text' })
  const stat = vi.fn(disk.stat)
  // Bis zum nächsten Austausch gilt die Kennung sowohl vor als auch nach dem Lesen.
  if (generation !== undefined) stat.mockResolvedValue({ ...replacement, identity: path, generation })
  const list = vi.fn(disk.list)
  const readBytes = vi.fn(disk.readBytes)
  const writing = vi.fn(() => ({ busy: false, stamp: 0 }))
  const shown: PreviewRead[] = []
  close = watchPreview({ ...disk, stat, list, readBytes, writing }, root, path, (value) => shown.push(value), {
    error: vi.fn()
  })
  await vi.advanceTimersByTimeAsync(0)
  expect(shown[0]).toMatchObject({ text: 'Text' })
  async function rename(generation?: string) {
    await disk.remove(root, path)
    await disk.createExclusive(root, target, new TextEncoder().encode('Text'))
    stat.mockImplementation(async (...args) => {
      const found = await disk.stat(...args)
      if (args[1] !== target || 'reason' in found) return found
      return { ...found, identity: path, ...(generation === undefined ? {} : { generation }) }
    })
  }
  return { shown, stat, list, readBytes, writing, rename, disk }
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

it('verwirft eine wiederverwendete Kennung mit anderer Generation', async () => {
  const { shown, rename } = await watch('eins')
  await rename('zwei')
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toEqual(missing)
})

it('erkennt den Generationswechsel am selben Pfad trotz gleichen Stempels', async () => {
  const { shown, stat, readBytes, rename } = await watch('eins')
  stat.mockClear().mockResolvedValue({ ...replacement, identity: path, generation: 'zwei' })
  readBytes.mockResolvedValue(bytes('Neuer Text'))
  await vi.advanceTimersByTimeAsync(500)
  expect(stat).toHaveBeenCalledTimes(2)
  expect(shown.at(-1)).toMatchObject({ text: 'Neuer Text' })
  await rename('zwei')
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toEqual(moved)
})

function bytes(text: string) {
  const data = new TextEncoder().encode(text)
  return { data, size: data.length }
}

it.each([
  { mode: 'bekannter Text', text: 'Text', check: bytes('Fremd'), expected: moved },
  { mode: 'neuer Text', text: 'Neu', check: bytes('Fremd'), expected: missing },
  { mode: 'Lesefehler', text: 'Text', check: failed, expected: moved }
])('ordnet beim Austausch vor dem zweiten stat keine fremde Datei zu ($mode)', async ({ text, check, expected }) => {
  const { shown, stat, readBytes, rename, disk } = await watch()
  stat.mockResolvedValueOnce(failed).mockResolvedValueOnce(replacement)
  readBytes.mockResolvedValueOnce(bytes(text)).mockResolvedValueOnce(check)
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.at(-1)).toMatchObject({ text, readOnly: true })
  await rename()
  await disk.createExclusive(root, other, bytes('Fremd').data)
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown.at(-1)).toEqual(expected)
  expect(readBytes).toHaveBeenCalledTimes(3)
})

it.each(['Abmeldung', 'Schreiben'])('verwirft die Nachprüfung bei %s', async (mode) => {
  const { shown, stat, readBytes, writing } = await watch()
  stat.mockResolvedValueOnce(failed).mockResolvedValueOnce(replacement)
  readBytes.mockResolvedValueOnce(bytes('Überholt')).mockImplementationOnce(async () => {
    if (mode === 'Abmeldung') close?.()
    else writing.mockReturnValue({ busy: false, stamp: 1 })
    return bytes('Überholt')
  })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown).toHaveLength(1)
  expect(readBytes).toHaveBeenCalledTimes(3)
})

it('behält eine bestätigte neue Eingabe bei anhaltendem stat-Fehler ohne Dauerlesen', async () => {
  const { shown, stat, readBytes, rename, disk } = await watch()
  stat.mockResolvedValue(failed).mockResolvedValueOnce(failed).mockResolvedValueOnce(replacement)
  readBytes.mockResolvedValueOnce(bytes('Neu')).mockResolvedValueOnce(bytes('Neu'))
  await vi.advanceTimersByTimeAsync(120_000)
  expect(shown.slice(1)).toEqual([expect.objectContaining({ text: 'Neu', readOnly: true })])
  expect(readBytes).toHaveBeenCalledTimes(3)
  await rename()
  await disk.createExclusive(root, other, bytes('Neu').data)
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown.at(-1)).toEqual({ ...missing, movedTo: other })
})

it.each([true, false])(
  'prüft beim Ende der Lesesperre erneut die Kennung und Rechte (schreibbar %s)',
  async (writable) => {
    const { shown, stat, readBytes, rename, disk } = await watch()
    const old = { ...replacement, identity: path, stamp: 'g1' }
    stat
      .mockResolvedValueOnce(old)
      .mockResolvedValueOnce(old)
      .mockResolvedValue({ ...replacement, writable })
    readBytes.mockResolvedValueOnce(failed).mockResolvedValue(bytes('Ersatz'))
    await vi.advanceTimersByTimeAsync(500)
    expect(shown.at(-1)).toMatchObject({ reason: 'unreadable' })
    // Beim Nachlesen wird die bisherige Datei verschoben und eine andere an ihren Platz gesetzt.
    await vi.advanceTimersByTimeAsync(500)
    expect(shown.at(-1)).toMatchObject({ text: 'Ersatz' })
    if (!writable) expect(shown.at(-1)).toMatchObject({ readOnly: true })
    await rename()
    await disk.createExclusive(root, other, bytes('Ersatz').data)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(shown.at(-1)).toEqual({ ...missing, movedTo: other })
  }
)

it.each(['file', 'folder'] as const)(
  'kontrolliert nach neuem Stempel (%s) den Ersatz und dessen Schreibschutz',
  async (kind) => {
    const { shown, stat, readBytes, rename, disk } = await watch()
    const old = { ...replacement, identity: path, stamp: 'g1' }
    stat
      .mockResolvedValueOnce(old)
      .mockResolvedValueOnce({ ...old, kind, stamp: 'g2' })
      .mockResolvedValue({ ...replacement, writable: false })
    readBytes.mockResolvedValueOnce(failed).mockResolvedValue(bytes('Ersatz'))
    await vi.advanceTimersByTimeAsync(500)
    expect(shown.at(-1)).toMatchObject({ reason: 'unreadable' })
    await vi.advanceTimersByTimeAsync(500)
    expect.soft(shown.at(-1)).toMatchObject({ text: 'Ersatz', readOnly: true })
    await rename()
    await disk.createExclusive(root, other, bytes('Ersatz').data)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(shown.at(-1)).toEqual({ ...missing, movedTo: other })
  }
)

it('verwirft zwei überholte Lesungen und wartet bis zum nächsten Blick', async () => {
  const { shown, stat, readBytes } = await watch()
  const old = { ...replacement, identity: path, stamp: 'g1' }
  stat
    .mockResolvedValueOnce(old)
    .mockResolvedValueOnce(old)
    .mockResolvedValueOnce(replacement)
    .mockResolvedValue({ ...replacement, stamp: 'g3', identity: 'neu', writable: false })
  readBytes
    .mockResolvedValueOnce(failed)
    .mockResolvedValueOnce(bytes('Veraltet'))
    .mockResolvedValueOnce(bytes('Auch veraltet'))
    .mockResolvedValue(bytes('Aktuell'))
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.at(-1)).toMatchObject({ reason: 'unreadable' })
  expect(readBytes).toHaveBeenCalledTimes(4)
  await vi.advanceTimersByTimeAsync(2_000)
  expect(shown.slice(2)).toEqual([expect.objectContaining({ text: 'Aktuell', readOnly: true })])
})

it.each(['andere Datei', 'weiterer harter Verweis', 'einziger Treffer'])(
  'unterscheidet beim Umbenennen auch nicht als Ziel zulässige Namen (%s)',
  async (kind) => {
    const { rename, stat, shown, disk } = await watch()
    const neighbor = entryPath('Liste?.md')
    await disk.createExclusive(root, neighbor, new TextEncoder().encode('Text'))
    await rename()
    if (kind === 'einziger Treffer') await disk.remove(root, target)
    const real = stat.getMockImplementation()!
    stat.mockImplementation(async (...args) => {
      const current = await real(...args)
      if (args[1] !== neighbor || 'reason' in current || kind === 'andere Datei') return current
      return { ...current, identity: path }
    })
    await vi.advanceTimersByTimeAsync(3_000)
    expect(shown.slice(1)).toEqual([kind === 'andere Datei' ? moved : missing])
  }
)

it('erkennt die Rückkehr nach zweimal bestätigtem Fehlen auch ohne neuen Stempel', async () => {
  const { stat, readBytes, shown } = await watch()
  const original = stat.getMockImplementation()!
  stat.mockImplementation(async (...args) => {
    const found = await original(...args)
    return 'reason' in found ? found : { ...found, stamp: 'neu' }
  })
  readBytes.mockResolvedValueOnce({ reason: 'missing' }).mockResolvedValueOnce({ reason: 'missing' })
  await vi.advanceTimersByTimeAsync(60_000)
  expect(shown.slice(1)).toEqual([missing])
  expect(readBytes).toHaveBeenCalledTimes(3)
  await vi.advanceTimersByTimeAsync(5_000)
  expect(shown.slice(2)).toEqual([expect.objectContaining({ text: 'Text' })])
})

it('übernimmt nach gesperrter Suche den bestätigten Text sofort', async () => {
  const { stat, readBytes, list, shown } = await watch()
  const original = stat.getMockImplementation()!
  stat.mockImplementation(async (...args) => {
    const found = await original(...args)
    return 'reason' in found ? found : { ...found, stamp: 'neu' }
  })
  readBytes.mockResolvedValueOnce({ reason: 'missing' }).mockResolvedValueOnce({ reason: 'missing' })
  list.mockResolvedValueOnce(failed)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.slice(1)).toEqual([missing])
  await vi.advanceTimersByTimeAsync(500)
  expect(shown.slice(2)).toEqual([expect.objectContaining({ text: 'Text' })])
  await vi.advanceTimersByTimeAsync(65_000)
  expect(readBytes).toHaveBeenCalledTimes(4)
  expect(list).toHaveBeenCalledTimes(2)
})

it('liest nicht fortwährend einen Ordner, der die alte Datei ersetzt', async () => {
  const { disk, shown, readBytes } = await watch()
  await disk.remove(root, path)
  await disk.makeFolder(root, path)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(shown.slice(1)).toEqual([missing])
  const calls = readBytes.mock.calls.length
  await vi.advanceTimersByTimeAsync(125_000)
  expect(shown.slice(1)).toEqual([missing])
  expect(readBytes).toHaveBeenCalledTimes(calls)
})
