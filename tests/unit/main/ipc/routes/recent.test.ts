import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { recent } from '@src/shared/contract/recent'
import { absolutePath, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import { createAppData } from '@src/main/adapters/app-data'
import type { AppData } from '@src/main/ports/app-data'
import type { EntryKind } from '@src/main/ports/environment-files'
import type { Page } from '@src/main/ports/page'
import { routeRecent } from '@src/main/ipc/routes/recent'
import { routeHarness } from '@tests/support/route-harness'

let folder: string
let data: AppData
const root = absolutePath('/projekte/minimap')
const inFolder = { id: 1 } as Page
const onStartPage = { id: 2 } as Page
const existing = new Set(['da.md'])
const log = { error: vi.fn() }

function route() {
  const files = {
    kind: async (_root: AbsolutePath, entry: EntryPath): Promise<EntryKind> => (existing.has(entry) ? 'file' : 'other')
  }
  const registry = { environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : undefined) }
  return routeHarness<Page>((router) => routeRecent(router, data, files, registry, log))
}

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-recent-route-'))
  data = createAppData((name) => join(folder, name))
})

afterEach(() => rmSync(folder, { recursive: true, force: true }))

it('merkt Geöffnetes für den Ordner des Fensters und nennt es zurück, das Neueste zuerst', async () => {
  const harness = route()
  harness.send(recent.note, { kind: 'session', id: 's1' }, inFolder)
  harness.send(recent.note, { kind: 'file', id: 'da.md' }, inFolder)
  const list = await harness.call(recent.list, undefined, inFolder)
  expect(list.map(({ kind, id }) => [kind, id])).toEqual([
    ['file', 'da.md'],
    ['session', 's1']
  ])
})

it('lässt verschwundene Dateien still weg, behält sie aber gemerkt', async () => {
  const harness = route()
  harness.send(recent.note, { kind: 'file', id: 'weg.md' }, inFolder)
  harness.send(recent.note, { kind: 'file', id: '../draußen.md' }, inFolder)
  expect(await harness.call(recent.list, undefined, inFolder)).toEqual([])
  existing.add('weg.md')
  expect((await harness.call(recent.list, undefined, inFolder)).map(({ id }) => id)).toEqual(['weg.md'])
})

it('ist ohne Ordner leer und merkt dort nichts', async () => {
  const harness = route()
  harness.send(recent.note, { kind: 'action', id: 'save' }, onStartPage)
  expect(await harness.call(recent.list, undefined, onStartPage)).toEqual([])
  expect(await harness.call(recent.list, undefined, inFolder)).toEqual([])
})
