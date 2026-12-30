/** Dateien und Fassungen der Einstellungsschicht (app-rahmen/118): Ablage je Geltung, kaputte und neuere Dateien. */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { memoryFiles } from '@tests/fakes/memory-files'
import { appPlace, localPlace } from '@tests/fakes/setting-values'

const folder = absolutePath('/projekt')
const other = absolutePath('/anderes')
const project = { folder, owner: 'core' }
/** Je Datei die Sperre gegen einen zweiten Prozess daneben. */
const PROFILE_FILES = ['folder-settings.json', 'setting-values.json'].flatMap((name) => [name, `${name}.lock`])
const PROJECT_FILE = '.minimap/extension-settings/core.json'

function setUp(contents: Record<string, string> = {}, projectFiles: Record<string, string> = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'minimap-setting-values-'))
  onTestFinished(() => rmSync(profile, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(contents)) writeFileSync(join(profile, name), text)
  const files = memoryFiles(projectFiles)
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
  const store = jsonSettingValues(
    createAppData((name) => join(profile, name), log),
    files,
    'posix'
  )
  const text = (name: string) => readFileSync(join(profile, name), 'utf8')
  const inProject = (name = PROJECT_FILE) => new TextDecoder().decode(files.contents().get(name))
  return { store, profile, text, inProject, names: () => readdirSync(profile).sort() }
}

describe('Ablage je Geltung', () => {
  it('legt `app` und `local` ins Profil und das Übrige unter .minimap/ in den Projektordner', async () => {
    const { store, text, inProject, names } = setUp()
    store.write(appPlace, 'core.a', 1)
    store.write(localPlace(folder), 'core.b', 2)
    expect(await store.writeProject(project, 'core.c', 3)).toBeUndefined()

    expect(names()).toEqual(PROFILE_FILES)
    expect(JSON.parse(text('setting-values.json'))).toEqual({ version: 1, 'core.a': 1 })
    expect(JSON.parse(text('folder-settings.json'))).toEqual({ version: 1, '/projekt': { 'core.b': 2 } })
    expect(inProject()).toBe('{\n  "c": 3\n}\n')
  })

  it('liest die Werte je Ordner, die Erweiterungen heute schon speichern', async () => {
    const { store } = setUp({}, { '.minimap/extension-settings/probe.json': '\uFEFF{"grenze": 5, "version": 7}' })
    expect(await store.readProject({ folder, owner: 'probe' })).toEqual({
      values: { 'probe.grenze': 5, 'probe.version': 7 }
    })
  })
})

describe('Eine Datei neuerer Fassung', () => {
  it('bleibt im Profil und im Projekt unverändert; Lesen und Schreiben nennen den Grund', async () => {
    const newer = '{"version":99,"core.a":"später"}'
    const newerProject = '{"$version":2,"c":"später"}'
    const { store, text, inProject, names } = setUp(
      { 'setting-values.json': newer, 'folder-settings.json': newer },
      { [PROJECT_FILE]: newerProject }
    )
    const reason = { reason: 'unsupported-version' }
    for (const place of [appPlace, localPlace(folder)]) {
      expect(store.read(place)).toEqual(reason)
      expect(store.write(place, 'core.a', 1)).toEqual(reason)
    }
    expect(await store.readProject(project)).toEqual(reason)
    expect(await store.writeProject(project, 'core.c', 1)).toEqual(reason)
    expect(text('setting-values.json')).toBe(newer)
    expect(text('folder-settings.json')).toBe(newer)
    expect(inProject()).toBe(newerProject)
    expect(names()).toEqual(PROFILE_FILES)
  })
})

describe('Eine kaputte Datei', () => {
  it('bleibt im Profil als Sicherung, und die neue merkt sich, dass sie eine ersetzt', () => {
    const { store, text, names } = setUp({ 'setting-values.json': '{"core.a": tru' })
    expect(store.read(appPlace)).toEqual({ reason: 'corrupt' })
    expect(store.write(appPlace, 'core.b', 1)).toBeUndefined()
    expect(store.read(appPlace)).toEqual({ values: { 'core.b': 1 }, replaced: true })
    store.write(appPlace, 'core.c', 2)
    expect(store.read(appPlace)).toEqual({ values: { 'core.b': 1, 'core.c': 2 }, replaced: true })
    const backup = names().find((name) => name.startsWith('setting-values.json.corrupt-'))
    expect(text(backup ?? '')).toBe('{"core.a": tru')
  })

  it('gilt je Ordner für jeden Ordner der Datei', () => {
    const { store } = setUp({ 'folder-settings.json': '[]' })
    expect(store.read(localPlace(folder))).toEqual({ reason: 'corrupt' })
    store.write(localPlace(folder), 'core.a', 1)
    expect(store.read(localPlace(folder))).toEqual({ values: { 'core.a': 1 }, replaced: true })
    expect(store.read(localPlace(other))).toEqual({ values: {}, replaced: true })
  })

  it('kostet als einzelner Eintrag eines Ordners nur diesen Ordner', () => {
    const { store } = setUp({ 'folder-settings.json': '{"/projekt": 5, "/anderes": {"core.a": 2}}' })
    expect(store.read(localPlace(folder))).toEqual({ reason: 'corrupt' })
    store.write(localPlace(folder), 'core.a', 1)
    expect(store.read(localPlace(folder))).toEqual({ values: { 'core.a': 1 }, replaced: true })
    expect(store.read(localPlace(other))).toEqual({ values: { 'core.a': 2 } })
  })

  it('gilt nie als fehlend, wenn das Schreiben nach der Sicherung scheitert', () => {
    const { store, profile } = setUp({ 'setting-values.json': '{' })
    // Der Wert lässt sich nicht als JSON schreiben: so scheitert erst der Schritt nach der Sicherung.
    expect(store.write(appPlace, 'core.a', 1n)).toEqual({ reason: 'io' })
    expect(readdirSync(profile)).toContain('setting-values.json')
    expect(store.read(appPlace)).toEqual({ reason: 'corrupt' })
  })

  it('bleibt im Projekt liegen: Sie gehört dem Team', async () => {
    const conflict = '<<<<<<< HEAD\n{"c": 1}\n'
    const { store, inProject } = setUp({}, { [PROJECT_FILE]: conflict })
    expect(await store.readProject(project)).toEqual({ reason: 'corrupt' })
    expect(await store.writeProject(project, 'core.c', 2)).toEqual({ reason: 'corrupt' })
    expect(inProject()).toBe(conflict)
  })
})

it('meldet eine Datei, die sich nicht lesen lässt, statt sie als leer zu nehmen', () => {
  const { store, profile } = setUp()
  mkdirSync(join(profile, 'setting-values.json'))
  expect(store.read(appPlace)).toEqual({ reason: 'io' })
  expect(store.write(appPlace, 'core.a', 1)).toEqual({ reason: 'io' })
})

describe('Wer sehr oft fragt', () => {
  function counted() {
    const profile = mkdtempSync(join(tmpdir(), 'minimap-setting-values-'))
    onTestFinished(() => rmSync(profile, { recursive: true, force: true }))
    const path = join(profile, 'setting-values.json')
    const data = createAppData((name) => join(profile, name))
    const read = vi.fn(data.read)
    const store = jsonSettingValues({ ...data, read }, memoryFiles({}), 'posix')
    /** Schreibt an der App vorbei. */
    const put = (value: number) => writeFileSync(path, JSON.stringify({ version: 1, 'core.a': value }))
    return { store, read, put }
  }
  const inAnHour = () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 3_600_000 })
    onTestFinished(() => void vi.useRealTimers())
  }

  it('bekommt dasselbe Objekt, ohne dass die unveränderte Datei noch einmal gelesen wird', () => {
    const { store, read, put } = counted()
    put(1)
    inAnHour()
    const first = store.read(appPlace)
    expect(first).toMatchObject({ values: { 'core.a': 1 } })
    expect(store.read(appPlace)).toBe(first)
    expect(read).toHaveBeenCalledOnce()
    // Eine andere Fassung von außen gilt bei der nächsten Frage.
    put(22)
    expect(store.read(appPlace)).toMatchObject({ values: { 'core.a': 22 } })
  })

  it('bekommt eine eben erst geänderte Datei jedes Mal frisch: Ihr Stempel trägt noch nicht', () => {
    const { store, read, put } = counted()
    put(1)
    store.read(appPlace)
    put(2)
    expect(store.read(appPlace)).toMatchObject({ values: { 'core.a': 2 } })
    expect(read).toHaveBeenCalledTimes(2)
  })
})
