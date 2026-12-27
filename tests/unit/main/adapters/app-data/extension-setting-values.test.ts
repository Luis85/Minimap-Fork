/**
 * Einstellungen und Daten einer Erweiterung in den Nutzerdaten (erweiterungen/09, Q18, 52) mit dem echten Adapter der
 * App-Daten: Der Adapter setzt in jede Datei `version` (die Fassung der App) und nimmt sie beim Lesen weg. Darum liegen
 * die Werte der Erweiterung unter einem eigenen Schlüssel (`settings`, `data`): Ein Schlüssel `version` der Erweiterung
 * überschreibt so nicht die Fassung der Datei. Die ältere Form mit den Werten oben in der Datei liest der Speicher
 * weiter und schreibt sie beim nächsten Speichern in die neue.
 */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { extensionSettingValues, jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { createAppData } from '@src/main/adapters/app-data'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

let folder: string

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'minimap-extension-store-'))
})

afterEach(() => rm(folder, { recursive: true, force: true }))

const app = { storage: 'app' } as const
const local = { storage: 'local', folder: absolutePath('/repo') } as const

/** Die Ablagen von `probe`; `owned` nennt die Namen, die nur der Besitzer setzt. */
function store(owned: readonly string[] = [], fromProject = false) {
  const data = createAppData((file) => join(folder, file))
  const values = extensionSettingValues(data, jsonSettingValues(data, memoryFiles({}), 'posix'))
  const isOwned = (key: string) => owned.includes(key.replace('probe.', ''))
  return { ...jsonExtensions(data, { error: () => {} }), ...values({ id: 'probe', isOwned, fromProject }) }
}

const onDisk = async (file: string) => JSON.parse(await readFile(join(folder, file), 'utf8')) as unknown

describe('Ablage der Erweiterung in den Nutzerdaten (erweiterungen/09, Q18)', () => {
  it('ein Schlüssel `version` der Erweiterung überschreibt nicht die Fassung der Datei', async () => {
    const own = store()
    expect(own.write(app, 'probe.version', 5)).toBeUndefined()
    expect(own.write(app, 'probe.grenze', 3)).toBeUndefined()
    expect(own.read(app)).toEqual({ values: { 'probe.version': 5, 'probe.grenze': 3 } })
    expect(await onDisk('extension-data/probe/settings.json')).toEqual({
      version: 1,
      settings: { version: 5, grenze: 3 }
    })

    expect(own.saveData('probe', { version: 9, zahl: 1 })).toEqual({ saved: true })
    expect(own.saveData('probe', { version: 9, zahl: 2 })).toEqual({ saved: true })
    expect(own.loadData('probe')).toEqual({ data: { version: 9, zahl: 2 } })
    expect(await onDisk('extension-data/probe/data.json')).toEqual({ version: 1, data: { version: 9, zahl: 2 } })
  })

  it('liest die ältere Form mit den Werten oben in der Datei und schreibt sie in die neue', async () => {
    await mkdir(join(folder, 'extension-data', 'probe'), { recursive: true })
    await writeFile(join(folder, 'extension-data/probe/settings.json'), JSON.stringify({ version: 1, grenze: 3 }))
    await writeFile(join(folder, 'extension-data/probe/data.json'), JSON.stringify({ version: 1, zahl: 1 }))
    const own = store()

    expect(own.read(app)).toEqual({ values: { 'probe.grenze': 3 } })
    expect(own.loadData('probe')).toEqual({ data: { zahl: 1 } })
    expect(own.write(app, 'probe.nurOffen', true)).toBeUndefined()
    expect(await onDisk('extension-data/probe/settings.json')).toEqual({
      version: 1,
      settings: { grenze: 3, nurOffen: true }
    })
  })

  it('eine Datei einer neueren Fassung bleibt unverändert, und das Speichern meldet failed', async () => {
    await mkdir(join(folder, 'extension-data', 'probe'), { recursive: true })
    await writeFile(join(folder, 'extension-data/probe/data.json'), JSON.stringify({ version: 2, data: {} }))
    const own = store()

    expect(own.saveData('probe', { zahl: 1 })).toEqual({ reason: 'failed' })
    expect(own.write(app, 'probe.grenze', 3)).toBeUndefined()
    expect(await onDisk('extension-data/probe/data.json')).toEqual({ version: 2, data: {} })
  })
  it('legt getrennt ab, was nur der Besitzer setzt, und meldet einen Wert ohne Rechte als unlesbar, statt ihn als einen mit zu lesen', async () => {
    const plain = store()
    expect(plain.write(app, 'probe.senden', true)).toBeUndefined()
    const owned = store(['senden'])
    expect(owned.read(app)).toEqual({ values: {}, unreadable: ['probe.senden'] })
    expect(owned.write(app, 'probe.senden', false)).toBeUndefined()
    expect(owned.read(app)).toEqual({ values: { 'probe.senden': false } })
    expect(plain.read(app)).toEqual({ values: { 'probe.senden': true } })
    expect(await onDisk('extension-data/probe/settings.json')).toMatchObject({
      settings: { senden: true, $owned: { senden: false } }
    })
  })

  it('sagt nach einer kaputten Datei, dass sie ersetzt ist, auch wenn nur der Teil des Besitzers kaputt war', async () => {
    const file = join(folder, 'extension-data/probe/settings.json')
    await mkdir(join(folder, 'extension-data', 'probe'), { recursive: true })
    await writeFile(file, '{ kaputt')
    expect(store().read(app)).toEqual({ reason: 'corrupt' })
    expect(store().write(app, 'probe.grenze', 3)).toBeUndefined()
    expect(store().read(app)).toEqual({ values: { 'probe.grenze': 3 }, replaced: true })
    await writeFile(file, JSON.stringify({ version: 1, settings: { grenze: 3, $owned: 'x' } }))
    expect(store(['senden']).read(app)).toEqual({ values: { 'probe.grenze': 3 }, replaced: true })
  })

  it('hält die Werte je Ordner einer Erweiterung aus einem Projekt von denen einer installierten fern', () => {
    const [installed, fromProject] = [store(['senden']), store(['senden'], true)]
    expect(fromProject.write(local, 'probe.senden', true)).toBeUndefined()
    expect(installed.read(local)).toEqual({ values: {} })
    expect(installed.write(local, 'probe.senden', false)).toBeUndefined()
    expect(fromProject.read(local)).toEqual({ values: { 'probe.senden': true } })
    const folders = fromProject.readFolders()
    expect('folders' in folders && [...folders.folders]).toEqual([[local.folder, { values: { 'probe.senden': true } }]])
  })

  it.each([false, true])(
    'trennt je Ordner nach dem Merkmal, wie für alle Ordner; aus einem Projekt: %s',
    (fromProject) => {
      const [plain, owned] = [store([], fromProject), store(['senden'], fromProject)]
      expect(plain.write(local, 'probe.senden', true)).toBeUndefined()
      const left = { values: {}, unreadable: ['probe.senden'] }
      expect(owned.read(local)).toEqual(left)
      const folders = owned.readFolders()
      expect('folders' in folders && [...folders.folders]).toEqual([[local.folder, left]])
      expect(owned.write(local, 'probe.senden', false)).toBeUndefined()
      expect(owned.read(local)).toEqual({ values: { 'probe.senden': false } })
      expect(plain.read(local)).toEqual({ values: { 'probe.senden': true } })
    }
  )

  it('aus einem Projekt zählt auch, was für alle Ordner ohne Rechte dasteht: Mit Rechten gilt es nur noch je Ordner', async () => {
    const [plain, owned] = [store([], true), store(['senden'], true)]
    expect(owned.read(local)).toEqual({ values: {} })
    expect(plain.write(app, 'probe.senden', false)).toBeUndefined()
    expect(owned.read(local)).toEqual({ values: {}, unreadable: ['probe.senden'] })
    await writeFile(join(folder, 'extension-data/probe/settings.json'), '{ kaputt')
    expect(owned.read(local)).toEqual({ values: {}, replaced: true })
  })
})
