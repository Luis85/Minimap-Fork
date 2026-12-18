/**
 * Was der Lader dem Erweiterungs-Host-Prozess gibt (erweiterungen/12): die Haupt-Teile der bereiten Erweiterungen aus
 * den Nutzerdaten und aus vertrauten Ordnern, als geprüfter Code. Aus einem Ordner nur Bytes mit dem Hash der Lesung
 * (erweiterungen/11), sonst liefe zwischen Liste und Start ungeprüfter Code. Im abgesicherten Start (Q23) läuft von
 * Nutzern nichts: kein Haupt-Teil, kein Bündel, Zustand `safe-mode`. Mit dem echten Datei-Port in einem Temp-Ordner.
 */
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { extensionUrl } from '@src/shared/extension-api/hosting'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createUserExtensions } from '@src/main/ipc/plugins/user-extensions'
import { memoryAppData } from '@tests/fakes/app-data'

let temp: string
let users: string
let folder: AbsolutePath

const manifest = (id: string, main?: string) =>
  JSON.stringify({
    id,
    name: id,
    version: '1.0.0',
    minAppVersion: '0.1.0',
    renderer: 'dist/renderer.js',
    ...(main && { main }),
    messages: { en: {} }
  })

async function extension(root: string, id: string, main?: string) {
  await mkdir(join(root, id, 'dist'), { recursive: true })
  await writeFile(join(root, id, 'extension.json'), manifest(id, main && 'dist/main.js'))
  await writeFile(join(root, id, 'dist', 'renderer.js'), 'export default {}')
  if (main) await writeFile(join(root, id, 'dist', 'main.js'), main)
}

beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-host-')))
  users = join(temp, 'nutzerdaten')
  folder = absolutePath(join(temp, 'ordner'))
  await extension(users, 'zaehler', 'export default { zaehler: 1 }')
  await extension(users, 'nur-oberflaeche')
  await extension(join(folder, '.minimap', 'extensions'), 'team', 'export default { team: 1 }')
})

afterEach(async () => {
  await rm(temp, { recursive: true, force: true })
})

const loader = (safeMode = false) =>
  createUserExtensions({
    files: environmentFiles,
    userFolder: absolutePath(users),
    appVersion: '0.1.0',
    reserved: [],
    data: memoryAppData().appData,
    safeMode
  })

async function trusted() {
  const extensions = loader()
  const listed = await extensions.list(folder)
  const hash = listed.find(({ id }) => id === 'team')?.hash
  if (!hash) throw new Error('kein Hash')
  extensions.trust(folder, { team: hash })
  await extensions.list(folder)
  return extensions
}

describe('Haupt-Teile für den Erweiterungs-Host (erweiterungen/12)', () => {
  it('aus den Nutzerdaten jede bereite mit main, mit Manifest und Code; ohne main keine', async () => {
    const extensions = loader()
    await extensions.list()
    const parts = await extensions.mainParts()
    expect(parts.map(({ key, code }) => ({ key, code }))).toEqual([
      { key: 'zaehler', code: 'export default { zaehler: 1 }' }
    ])
    expect(parts[0]?.manifest).toMatchObject({ id: 'zaehler', main: 'dist/main.js' })
  })

  it('aus einem Ordner erst nach dem Vertrauen, unter <id>.<scope>', async () => {
    const untrusted = loader()
    await untrusted.list(folder)
    expect((await untrusted.mainParts()).map(({ key }) => key)).toEqual(['zaehler'])

    const extensions = await trusted()
    expect((await extensions.mainParts()).map(({ key }) => key)).toEqual(['zaehler', 'team.f1'])
    expect(extensions.keyOf('team', folder)).toBe('team.f1')
    expect(extensions.keyOf('zaehler', folder)).toBe('zaehler')
    expect(extensions.keyOf('fremd', folder)).toBeUndefined()
  })

  it('das Manifest der Instanz, die keyOf wählt: Nutzerdaten vor Ordner, ein fremder Ordner hat keins', async () => {
    const untrusted = loader()
    await untrusted.list(folder)
    expect(untrusted.manifestOf('team', folder)).toBeUndefined()

    const extensions = await trusted()
    expect(extensions.manifestOf('zaehler', folder)?.id).toBe('zaehler')
    expect(extensions.manifestOf('zaehler')?.id).toBe('zaehler')
    expect(extensions.manifestOf('team', folder)?.id).toBe('team')
    expect(extensions.manifestOf('team')).toBeUndefined()
    expect(extensions.manifestOf('team', absolutePath(join(temp, 'ungelesen')))).toBeUndefined()
    expect(extensions.manifestOf('fremd', folder)).toBeUndefined()
  })

  it('ändern sich die Bytes nach der Lesung, startet der Haupt-Teil aus dem Ordner nicht', async () => {
    const extensions = await trusted()
    await writeFile(join(folder, '.minimap', 'extensions', 'team', 'dist', 'main.js'), 'process.exit(9)')
    expect((await extensions.mainParts()).map(({ key }) => key)).toEqual(['zaehler'])
  })
})

describe('Abgesicherter Start ohne Nutzer-Erweiterungen (erweiterungen/12, Q23)', () => {
  it('die Liste zeigt sie mit Zustand safe-mode; kein Haupt-Teil, kein Bündel', async () => {
    const extensions = loader(true)
    const listed = await extensions.list(folder)
    expect(listed.map(({ id, state }) => ({ id, state }))).toEqual([
      { id: 'nur-oberflaeche', state: { kind: 'safe-mode' } },
      { id: 'zaehler', state: { kind: 'safe-mode' } },
      { id: 'team', state: { kind: 'safe-mode' } }
    ])
    expect(await extensions.mainParts()).toEqual([])
    expect((await extensions.respond(extensionUrl('zaehler', 'dist/renderer.js'))).status).toBe(404)
  })
})
