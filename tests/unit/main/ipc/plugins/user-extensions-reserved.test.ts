/**
 * Eine Kennung, die als Nutzer-Erweiterung mit `reserved-id` ausfiel, erfüllt das `uses` einer anderen
 * Nutzer-Erweiterung nicht (Q22, oberflaechen-architektur/26, RAHMEN26-1): Gemeint war die ausgefallene, nicht die
 * gleichnamige Kern-Erweiterung. Hier die Wege des Hauptprozesses, Erweiterungs-Host und App-Menü, vom echten Lader in
 * einem Temp-Ordner; das Fenster prüfen `user-entries.node.test.ts` und `user-extensions-reserved.node.test.ts`.
 */
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createExtensionHost } from '@src/main/ipc/plugins/extension-host'
import { createUserExtensions } from '@src/main/ipc/plugins/user-extensions'
import { createUserMenu } from '@src/main/ipc/plugins/user-menu'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { USER_DATA } from '@src/shared/extension-api/trust'
import { corePlugins } from '@src/shared/plugins'
import { memoryAppData } from '@tests/fakes/app-data'
import { probeManifest } from '@tests/support/user-probe'

let temp: string
let users: AbsolutePath
let folder: AbsolutePath
const inFolder = () => join(folder, '.minimap', 'extensions')

/** Schreibt eine Erweiterung mit Haupt-Teil und einem Befehl des Menüs, die `uses` nutzt. */
async function extension(root: string, id: string, uses: readonly string[] = []) {
  await mkdir(join(root, id), { recursive: true })
  const manifest = probeManifest(id, {
    main: 'main.js',
    uses,
    contributes: { commands: { los: { title: 'los', menu: 'view' } } },
    messages: { en: { los: 'Go' } }
  })
  await writeFile(join(root, id, 'extension.json'), JSON.stringify(manifest))
  await writeFile(join(root, id, 'main.js'), 'export default {}')
}

beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-reserved-')))
  users = absolutePath(join(temp, 'nutzerdaten'))
  folder = absolutePath(join(temp, 'ordner'))
  await mkdir(users)
})

afterEach(async () => {
  await rm(temp, { recursive: true, force: true })
})

/** Liest beide Orte, vertraut beiden (erweiterungen/97) und nennt, was im Host startet und im Menü steht. */
async function started() {
  const extensions = createUserExtensions({
    files: environmentFiles,
    userFolder: users,
    appVersion: '0.1.0',
    reserved: corePlugins.map(({ id }) => id),
    data: jsonExtensions(memoryAppData().appData, { error: () => {} })
  })
  const listed = await extensions.list(folder)
  const hashesOf = (at: 'user' | 'folder') =>
    Object.fromEntries(listed.flatMap(({ id, place, hash }) => (place === at && hash ? [[id, hash]] : [])))
  extensions.trust(USER_DATA, hashesOf('user'))
  extensions.trust(folder, hashesOf('folder'))
  await extensions.list(folder)
  const host = createExtensionHost({
    start: () => ({ dispose: vi.fn(), onExit: vi.fn() }),
    parts: () => extensions.mainParts(),
    disabled: () => [],
    safeMode: false,
    core: () => corePlugins.map(({ id }) => id),
    notify: vi.fn(),
    log: { error: vi.fn(), info: vi.fn() }
  })
  await host.refresh()
  const menu = createUserMenu({
    extensions,
    failures: () => host.failures(),
    settings: { get: (() => ({})) as never, onSet: () => () => undefined },
    host: 'linux'
  })
  const result = {
    host: (await host.parts()).map(({ key }) => key),
    menu: menu.commands(folder, 'en').map(({ id }) => id)
  }
  menu.dispose()
  host.dispose()
  return result
}

describe('uses auf eine Kennung, die mit reserved-id ausfiel (Q22)', () => {
  it('beide in den Nutzerdaten: Wer sie nutzt, startet nicht im Host und steht nicht im Menü, auch nicht mittelbar', async () => {
    await extension(users, 'board')
    await extension(users, 'direkt', ['board'])
    await extension(users, 'mittelbar', ['direkt'])
    await extension(users, 'frei')
    expect(await started()).toEqual({ host: ['frei'], menu: ['frei.los'] })
  })

  it('ist ihr Manifest kaputt oder fehlt es, startet auch nicht, wer sie nutzt (RAHMEN26-4)', async () => {
    await extension(users, 'board')
    await writeFile(join(users, 'board', 'extension.json'), '{ kaputt')
    await extension(users, 'direkt', ['board'])
    await extension(users, 'frei')
    expect(await started()).toEqual({ host: ['frei'], menu: ['frei.los'] })
  })

  it('beide im vertrauten Ordner: dort genauso', async () => {
    await extension(inFolder(), 'board')
    await extension(inFolder(), 'direkt', ['board'])
    await extension(inFolder(), 'frei')
    expect(await started()).toEqual({ host: ['frei.f1'], menu: ['frei.los'] })
  })

  it('fiel sie in den Nutzerdaten aus, gilt das auch für eine aus dem Ordner', async () => {
    await extension(users, 'board')
    await extension(inFolder(), 'direkt', ['board'])
    expect(await started()).toEqual({ host: [], menu: [] })
  })

  it('fiel sie in einem Ordner aus, hält das keine der Nutzerdaten auf: Deren uses meint den Kern', async () => {
    await extension(inFolder(), 'board')
    await extension(users, 'nutzer', ['board'])
    expect(await started()).toEqual({ host: ['nutzer'], menu: ['nutzer.los'] })
  })

  it.each(['git', 'canvas'])('ein ausgefallener Rest %s hält nichts auf, was heute läuft (RAHMEN26-W1)', async (id) => {
    await extension(users, id)
    await extension(users, 'nutzer', [id])
    await extension(users, 'mittelbar', ['nutzer'])
    const { host, menu } = await started()
    expect(host.toSorted()).toEqual(['mittelbar', 'nutzer'])
    expect(menu.toSorted()).toEqual(['mittelbar.los', 'nutzer.los'])
  })

  it('heißt keine Nutzer-Erweiterung so, erfüllt die Kern-Erweiterung uses wie bisher', async () => {
    await extension(users, 'nutzer', ['git', 'board'])
    await extension(inFolder(), 'team', ['git'])
    expect(await started()).toEqual({ host: ['nutzer', 'team.f1'], menu: ['nutzer.los', 'team.los'] })
  })
})
