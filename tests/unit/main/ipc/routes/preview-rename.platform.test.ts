/** Eine bestätigte Sicherung ersetzt die Datei auch vor dem nächsten Blick der offenen Vorschauen. */
import { link, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parse } from 'valibot'
import { expect, it, onTestFinished, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { preview } from '@src/shared/contract/preview'
import { jsonEditor } from '@src/main/adapters/app-data/editor-profile'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createPreviewTickets } from '@src/main/explorer/preview-tickets'
import { createPreviewWatch } from '@src/main/explorer/preview-watch'
import { routePreview } from '@src/main/ipc/routes/preview'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createImageResources } from '@src/main/page/image-resources'
import { createSettings } from '@src/main/settings'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { memorySettings } from '@tests/fakes/settings-store'
import { routeHarness } from '@tests/support/route-harness'
import { fakeSystemHost } from '@tests/unit/fake-system-host'

const path = 'Plan.md'
const moved = { kind: 'unavailable', reason: 'missing', movedTo: 'Neu.md' }
const unreadable = { kind: 'unavailable', reason: 'unreadable' }
const failed = { reason: 'failed' } as const

async function open(...slots: string[]) {
  const root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-rename-'))))
  const source = join(root, path)
  const target = join(root, moved.movedTo)
  const sender = fakePage(1)
  const log = { error: vi.fn(), info: vi.fn() }
  const { scopeOf, endScopeOf } = createConnectionScopes(log.error)
  onTestFinished(async () => {
    endScopeOf(sender)
    vi.useRealTimers()
    await rm(root, { recursive: true, force: true })
  })
  await writeFile(source, 'Alt')
  const stat = vi.fn(environmentFiles.stat)
  const readBytes = vi.fn(environmentFiles.readBytes)
  const files = { ...environmentFiles, stat, readBytes }
  const registry = { environmentOf: () => ({ path: root, name: 'Projekt' }) }
  const images = createImageResources({ files, scopeOf, rootsOf: () => [], registry })
  const previews = createPreviewWatch({ files, images, scopeOf, log, tickets: createPreviewTickets() })
  const route = routeHarness((router) =>
    routePreview(router, {
      files,
      registry,
      scopeOf,
      previews,
      log,
      editor: jsonEditor(memoryAppData().appData),
      settings: createSettings({ store: memorySettings(), broadcast: vi.fn(), log }),
      host: 'win32',
      imageNetwork: async () => ({ reason: 'blocked' }),
      system: fakeSystemHost()
    })
  )
  const shown = (slot: string) =>
    sender.send.mock.calls
      .map(([, value]) => parse(preview.update.value, value))
      .filter((update) => update.slot === slot)
      .map((update) => update.preview)
  const close = (slot: string) => route.send(preview.show, { slot }, sender)
  const save = (expectedHash = files.hash.sha1OfBytes(Buffer.from('Alt'))) =>
    route.call(preview.save, { path, text: 'Gesichert', expectedHash, overwrite: false }, sender)

  // Jeder Wächter plant seinen nächsten Takt erst nach dem echten Dateizugriff.
  vi.useFakeTimers()
  async function poll(count = slots.length) {
    await vi.runOnlyPendingTimersAsync()
    await expect.poll(() => vi.getTimerCount(), { interval: 0 }).toBe(count)
    expect(log.error).not.toHaveBeenCalled()
  }
  for (const slot of slots) route.send(preview.show, { slot, path }, sender)
  await expect.poll(() => vi.getTimerCount(), { interval: 0 }).toBe(slots.length)
  for (const slot of slots) expect(shown(slot)).toMatchObject([{ text: 'Alt' }])
  async function again(slot: string) {
    route.send(preview.show, { slot, path }, sender)
    await expect.poll(() => vi.getTimerCount(), { interval: 0 }).toBe(slots.length)
  }
  return { root, source, target, save, shown, close, stat, readBytes, poll, again }
}

it.each(['Lesen', 'Abfrage und Lesen'])(
  'erkennt in beiden Feldern die gesicherte Datei trotz Sperre beim ersten Nachsehen (%s)',
  async (blocked) => {
    const { root, source, target, save, stat, readBytes, poll, shown } = await open('p1', 'p2')
    const backup = join(root, 'Sicherung.md')
    await link(source, backup)
    expect(await save()).toMatchObject({ ok: true })
    if (blocked === 'Abfrage und Lesen') stat.mockResolvedValue(failed)
    readBytes.mockResolvedValue(failed)
    await poll()
    for (const slot of ['p1', 'p2']) expect(shown(slot).at(-1)).toEqual(unreadable)

    stat.mockReset()
    readBytes.mockReset()
    await rename(source, target)
    await poll()
    expect(await readFile(target, 'utf8')).toBe('Gesichert')
    expect(await readFile(backup, 'utf8')).toBe('Alt')
    for (const slot of ['p1', 'p2']) expect(shown(slot).slice(1)).toEqual([unreadable, moved])
  }
)

it('behält nach abgelehntem Speichern die alte Kennung und meldet nur dem noch offenen Feld', async () => {
  const { source, target, save, close, poll, shown } = await open('p1', 'p2')
  close('p2')
  expect(await save('veraltet')).toMatchObject({ ok: false, reason: 'changed' })
  await rename(source, target)
  await poll(1)
  expect(shown('p1').slice(1)).toEqual([moved])
  expect(shown('p2')).toHaveLength(1)
  expect(await readFile(target, 'utf8')).toBe('Alt')
})

it('übernimmt die Kennung einer fremden, nie gelesenen Ersatzdatei nicht', async () => {
  const { root, source, target, save, readBytes, poll, shown } = await open('p1')
  expect(await save()).toMatchObject({ ok: true })
  const other = join(root, 'Fremd.md')
  await writeFile(other, 'Fremd')
  await rename(other, source)
  readBytes.mockResolvedValueOnce(failed)
  await poll()
  expect(shown('p1').at(-1)).toEqual(unreadable)
  await rename(source, target)
  await poll()
  expect(shown('p1').slice(1)).toEqual([unreadable, { kind: 'unavailable', reason: 'missing' }])
})

it('behält beim Nachlesen derselben Vorschau die gerade bestätigte Kennung', async () => {
  const { source, target, save, shown, readBytes, poll, again } = await open('p1')
  readBytes.mockResolvedValueOnce(failed)
  await writeFile(source, 'Sperre')
  await poll()
  await writeFile(source, 'Alt')
  expect(shown('p1').at(-1)).toEqual(unreadable)
  expect(await save()).toMatchObject({ ok: true })
  await rename(source, target)
  await again('p1')
  expect(shown('p1').at(-1)).toEqual(moved)
})

it.each(['nach dem Speichern', 'nach einer fremden Änderung'])(
  'bestätigt Text und Kennung zusammen beim ersten Blick %s',
  async (when) => {
    const { root, source, target, save, shown, readBytes, poll } = await open('p1')
    if (when === 'nach dem Speichern') expect(await save()).toMatchObject({ ok: true })
    else await writeFile(source, 'Änderung')
    readBytes.mockImplementationOnce(async (...args) => {
      await rename(source, target)
      await writeFile(source, 'Fremd')
      return environmentFiles.readBytes(...args)
    })
    await poll()
    expect(shown('p1').at(-1)).toMatchObject({ text: 'Fremd' })
    await rename(source, join(root, 'Fremd.md'))
    await poll()
    expect(shown('p1').at(-1)).toEqual({ ...moved, movedTo: 'Fremd.md' })
  }
)
