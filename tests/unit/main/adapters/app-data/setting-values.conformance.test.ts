/** Der Port `SettingValues` (app-rahmen/118): dieselben Fälle für die Dateien und den Speicherersatz. */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import type { SettingValues } from '@src/main/ports/setting-values'
import { memoryFiles } from '@tests/fakes/memory-files'
import { appPlace, localPlace, memorySettingValues } from '@tests/fakes/setting-values'

const folder = absolutePath('/projekt')
const other = absolutePath('/anderes')

function onDisk(): SettingValues {
  const profile = mkdtempSync(join(tmpdir(), 'minimap-setting-values-'))
  onTestFinished(() => rmSync(profile, { recursive: true, force: true }))
  return jsonSettingValues(
    createAppData((name) => join(profile, name)),
    memoryFiles({}),
    'posix'
  )
}

describe.each([
  { name: 'Dateien', open: onDisk },
  { name: 'Speicherersatz', open: (): SettingValues => memorySettingValues() }
])('Werte der Einstellungen: $name', ({ open }) => {
  it('liest ohne Datei keinen Wert', async () => {
    const store = open()
    expect(store.read(appPlace)).toEqual({ values: {} })
    expect(store.read(localPlace(folder))).toEqual({ values: {} })
    expect(await store.readProject({ folder, owner: 'core' })).toEqual({ values: {} })
  })

  it('hält die drei Ablagen und die Ordner getrennt und lässt benachbarte Werte stehen', async () => {
    const store = open()
    const project = { folder, owner: 'core' }
    expect(store.write(appPlace, 'core.a', 1)).toBeUndefined()
    expect(store.write(appPlace, 'core.b', [true])).toBeUndefined()
    expect(store.write(localPlace(folder), 'core.a', 2)).toBeUndefined()
    expect(store.write(localPlace(other), 'core.a', 3)).toBeUndefined()
    expect(await store.writeProject(project, 'core.a', 4)).toBeUndefined()
    expect(await store.writeProject(project, 'core.tief.b', { c: null })).toBeUndefined()

    expect(store.read(appPlace)).toEqual({ values: { 'core.a': 1, 'core.b': [true] } })
    expect(store.read(localPlace(folder))).toEqual({ values: { 'core.a': 2 } })
    expect(store.read(localPlace(other))).toEqual({ values: { 'core.a': 3 } })
    expect(await store.readProject(project)).toEqual({ values: { 'core.a': 4, 'core.tief.b': { c: null } } })
    expect(await store.readProject({ folder, owner: 'probe' })).toEqual({ values: {} })
  })

  it('zieht einen Schritt einmal um und lässt vorhandene Werte stehen (app-rahmen/120)', () => {
    const store = open()
    store.write(appPlace, 'core.a', 1)
    expect(store.move({ version: 3, values: { 'core.a': 9, 'core.b': null } })).toBeUndefined()
    expect(store.read(appPlace)).toEqual({ values: { 'core.a': 1, 'core.b': null }, moved: [3] })
    expect(store.move({ version: 3, values: { 'core.c': 1 } })).toEqual({ reason: 'moved' })
    store.write(appPlace, 'core.a', 2)
    expect(store.move({ version: 1, values: { 'core.c': 1 } })).toBeUndefined()
    expect(store.read(appPlace)).toEqual({ values: { 'core.a': 2, 'core.b': null, 'core.c': 1 }, moved: [3, 1] })
  })
})
