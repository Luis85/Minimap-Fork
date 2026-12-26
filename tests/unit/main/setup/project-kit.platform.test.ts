/**
 * Der Dienst des Projekt-Kits an echten Dateien (geteilte-domaene/11, ADR 0055): Er schreibt nur gegen den gezeigten Stand,
 * überschreibt eine abweichende Datei nie still, löscht nur mit Marker und folgt keinem Verweis.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createAppFiles } from '@src/main/host'
import { createProjectKits } from '@src/main/setup'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { KIT_FILE } from '@src/shared/project-kit/head'
import { kitParts, sampleKit } from '@tests/fakes/project-kit'
import { linkTo } from '@tests/files/data-folder-world'

const template = sampleKit(2)
const edited = `${template}// von Hand\n`
const foreign = 'console.log("eigenes Skript")\n'

let folder: AbsolutePath
beforeEach(async () => {
  folder = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-kit-'))))
})
afterEach(() => rm(folder, { recursive: true, force: true }))

const place = () => join(folder, '.minimap', 'kit.mjs')
const kitFor = (options?: Parameters<typeof kitParts>[1]) =>
  createProjectKits(kitParts(environmentFiles, options))(folder).for({ kind: 'owner' })

async function put(text: string) {
  await mkdir(join(folder, '.minimap'), { recursive: true })
  await writeFile(place(), text)
}
/** Alles im Ordner: je Eintrag sein Pfad. */
const entries = async () => (await readdir(folder, { recursive: true })).sort()

async function tokenOf(kit: ReturnType<typeof kitFor>, action: 'write' | 'remove') {
  const shown = await kit.preview(action)
  if ('reason' in shown) throw new Error(shown.reason)
  return shown.token
}

describe('Einrichten und Aktualisieren', () => {
  it('Zustand und Diff ändern nichts; erst Schreiben legt die Datei an, dann ist sie aktuell', async () => {
    const kit = kitFor()
    expect(await kit.status()).toMatchObject({ state: 'missing' })
    const shown = await kit.preview('write')
    expect(shown).toMatchObject({ status: { state: 'missing' }, diff: { hunks: [{ lines: { length: 2 } }] } })
    expect(await entries()).toEqual([])
    const token = await tokenOf(kit, 'write')
    expect(await kit.write({ token, replace: false })).toMatchObject({ state: 'current', installed: 2 })
    expect(await readFile(place(), 'utf8')).toBe(template)
    expect(await entries()).toEqual(['.minimap', join('.minimap', 'kit.mjs')])
  })

  it('eine veraltete Datei wird ersetzt, ohne eigene Bestätigung', async () => {
    await put(sampleKit(1))
    const kit = kitFor()
    expect(await kit.write({ token: await tokenOf(kit, 'write'), replace: false })).toMatchObject({ state: 'current' })
    expect(await readFile(place(), 'utf8')).toBe(template)
  })

  it('eine aktuelle mit Windows-Zeilenenden bleibt, wie sie ist', async () => {
    const windows = template.replaceAll('\n', '\r\n')
    await put(windows)
    const kit = kitFor()
    expect(await kit.write({ token: await tokenOf(kit, 'write'), replace: true })).toMatchObject({ state: 'current' })
    expect(await readFile(place(), 'utf8')).toBe(windows)
  })
})

describe('Eine abweichende Datei', () => {
  it.each([
    ['von Hand geändert', edited],
    ['ohne Marker', foreign],
    ['neuer als die App', sampleKit(3)]
  ])('%s: ohne Bestätigung bleibt sie, mit wird sie ersetzt', async (_name, text) => {
    await put(text)
    const kit = kitFor()
    const token = await tokenOf(kit, 'write')
    expect(await kit.write({ token, replace: false })).toEqual({ reason: 'kit-modified' })
    expect(await readFile(place(), 'utf8')).toBe(text)
    expect(await kit.write({ token, replace: true })).toMatchObject({ state: 'current' })
  })

  it('nach dem Diff geändert, entstanden oder verschwunden: revision-changed, nichts geschrieben', async () => {
    const kit = kitFor()
    const absent = await tokenOf(kit, 'write')
    await put(sampleKit(1))
    expect(await kit.write({ token: absent, replace: true })).toEqual({ reason: 'revision-changed' })
    const [write, remove] = [await tokenOf(kit, 'write'), await tokenOf(kit, 'remove')]
    await put(edited)
    expect(await kit.write({ token: write, replace: true })).toEqual({ reason: 'revision-changed' })
    expect(await kit.remove({ token: remove, replace: true })).toEqual({ reason: 'revision-changed' })
    expect(await readFile(place(), 'utf8')).toBe(edited)
    await rm(place())
    expect(await kit.write({ token: write, replace: true })).toEqual({ reason: 'revision-changed' })
    expect(await entries()).toEqual(['.minimap'])
  })

  it('der Stand des einen Diffs gilt nicht für die andere Aktion', async () => {
    await put(sampleKit(1))
    const kit = kitFor()
    expect(await kit.remove({ token: await tokenOf(kit, 'write'), replace: true })).toEqual({
      reason: 'revision-changed'
    })
    expect(await readFile(place(), 'utf8')).toBe(sampleKit(1))
  })
})

describe('Entfernen', () => {
  it('löscht nur die Datei, der Ordner bleibt', async () => {
    await put(template)
    await writeFile(join(folder, '.minimap', 'workflow.json'), '{}')
    const kit = kitFor()
    expect(await kit.remove({ token: await tokenOf(kit, 'remove'), replace: false })).toMatchObject({
      state: 'missing'
    })
    expect(await entries()).toEqual(['.minimap', join('.minimap', 'workflow.json')])
    expect(await kit.preview('remove')).toEqual({ reason: 'missing' })
  })

  it('von Hand geändert nur mit Bestätigung', async () => {
    await put(edited)
    const kit = kitFor()
    const token = await tokenOf(kit, 'remove')
    expect(await kit.remove({ token, replace: false })).toEqual({ reason: 'kit-modified' })
    expect(await readFile(place(), 'utf8')).toBe(edited)
    expect(await kit.remove({ token, replace: true })).toMatchObject({ state: 'missing' })
  })

  it('ohne Marker nie, auch nicht mit dem Stand des Diffs zum Schreiben', async () => {
    await put(foreign)
    const kit = kitFor()
    expect(await kit.preview('remove')).toEqual({ reason: 'kit-foreign' })
    for (const token of [await tokenOf(kit, 'write'), 'a'.repeat(64)])
      expect(await kit.remove({ token, replace: true })).toHaveProperty('reason')
    expect(await readFile(place(), 'utf8')).toBe(foreign)
  })
})

describe('Was Minimap nicht anfasst', () => {
  it('ein Verweis als Ordner: fremd, sein Ziel bleibt, auch in der Umgebung', async () => {
    await mkdir(join(folder, 'anderswo'))
    await writeFile(join(folder, 'anderswo', 'kit.mjs'), sampleKit(1))
    await linkTo(join(folder, 'anderswo'), join(folder, '.minimap'))
    const kit = kitFor()
    expect(await kit.status()).toMatchObject({
      state: 'modified',
      deviation: 'link',
      writable: false,
      removable: false
    })
    for (const action of ['write', 'remove'] as const) {
      expect(await kit.preview(action)).toEqual({ reason: 'kit-foreign' })
      expect(await kit[action]({ token: 'a'.repeat(64), replace: true })).toHaveProperty('reason')
    }
    expect(await readFile(join(folder, 'anderswo', 'kit.mjs'), 'utf8')).toBe(sampleKit(1))
  })

  it('ein Ordner an der Stelle der Datei: nicht lesbar', async () => {
    await mkdir(place(), { recursive: true })
    expect(await kitFor().status()).toMatchObject({ state: 'modified', deviation: 'unreadable', writable: false })
  })

  it('erlaubt das Projekt keine Einrichtung, bleibt der Ordner leer', async () => {
    const kit = kitFor({ allowed: () => false })
    expect(await kit.preview('write')).toEqual({ reason: 'refused' })
    expect(await kit.write({ token: await tokenOf(kitFor(), 'write'), replace: true })).toEqual({ reason: 'refused' })
    expect(await entries()).toEqual([])
  })

  it('ohne Vorlage in der App antwortet jede Frage mit unavailable', async () => {
    const parts = kitParts(environmentFiles)
    const kit = createProjectKits({ ...parts, files: { ...parts.files, readTextAt: async () => undefined } })(folder)
    const service = kit.for({ kind: 'owner' })
    const change = { token: 'a'.repeat(64), replace: true }
    for (const answer of [service.status(), service.preview('write'), service.write(change), service.remove(change)])
      expect(await answer).toEqual({ reason: 'unavailable' })
  })

  it('scheitert das Schreiben, bleibt kein leerer Ordner zurück', async () => {
    const parts = kitParts(environmentFiles)
    const update = async () => ({ reason: 'no-space' as const })
    const kit = createProjectKits({ ...parts, files: { ...parts.files, update } })(folder).for({ kind: 'owner' })
    expect(await kit.write({ token: await tokenOf(kit, 'write'), replace: false })).toEqual({ reason: 'write-failed' })
    expect(await entries()).toEqual([])
  })
})

it('die echte Vorlage liest der Dienst aus dem Ordner der App', async () => {
  const folders = { userData: '/profil', logs: '/logs', appPath: process.cwd() }
  const appFiles = createAppFiles({ ...folders, version: '1.0.0', packaged: false, runtime: '1' })
  const kit = createProjectKits({ files: environmentFiles, appFiles, allowed: () => true })(folder).for({
    kind: 'owner'
  })
  expect(await kit.write({ token: await tokenOf(kit, 'write'), replace: false })).toMatchObject({ state: 'current' })
  expect(place()).toBe(join(folder, ...KIT_FILE.split('/')))
  const shipped = await readFile(join(process.cwd(), 'packages/project-kit/kit.mjs.txt'), 'utf8')
  expect((await readFile(place(), 'utf8')) === shipped).toBe(true)
})

it('die Vorlage liest er ohne Vergleich der Kennung: In `app.asar` nennt Electron jedes Mal eine andere', async () => {
  const parts = kitParts(environmentFiles)
  /** Wie unter Windows in der gepackten App: Ohne `follow` ist die Datei nicht zu lesen. */
  const readTextAt: typeof environmentFiles.readTextAt = async (_path, _max, options) =>
    options?.follow ? template : undefined
  const packed = createProjectKits({ ...parts, files: { ...parts.files, readTextAt } })(folder)
  expect(await packed.for({ kind: 'owner' }).status()).toMatchObject({ state: 'missing' })
})
