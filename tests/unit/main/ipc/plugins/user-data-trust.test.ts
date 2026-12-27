/**
 * Die Vertrauensfrage für Erweiterungen aus den Nutzerdaten (erweiterungen/97, E227, E269): Ohne Vertrauen läuft kein
 * Teil, auch wenn das Manifest weder `services` noch `calls` nennt. Das Vertrauen gilt im ganzen Profil je Kennung und
 * Hash, in jeder Umgebung und ohne Fenster; das je Ordner bleibt davon getrennt. Mit dem echten Datei-Port in einem
 * Temp-Ordner und der echten Aufsicht über den Erweiterungs-Host.
 */
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { extensionUrl } from '@src/shared/extension-api/hosting'
import { USER_DATA } from '@src/shared/extension-api/trust'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { createExtensionHost } from '@src/main/ipc/plugins/extension-host'
import { createUserExtensions, type UserExtensions } from '@src/main/ipc/plugins/user-extensions'
import { createUserMenu } from '@src/main/ipc/plugins/user-menu'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

let temp: string
let users: AbsolutePath
let first: AbsolutePath
let second: AbsolutePath

const manifest = (id: string) => ({
  id,
  name: id,
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  main: 'dist/main.js',
  contributes: { commands: { zaehlen: { title: 'count', menu: 'view' } } },
  messages: { en: { count: 'Count' } }
})
async function extension(root: string, id: string, code = 'export default {}') {
  await mkdir(join(root, id, 'dist'), { recursive: true })
  await writeFile(join(root, id, 'extension.json'), JSON.stringify(manifest(id)))
  await writeFile(join(root, id, 'dist', 'renderer.js'), code)
  await writeFile(join(root, id, 'dist', 'main.js'), code)
}
const inFolder = (root: string) => join(root, '.minimap', 'extensions')

beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-nutzer-vertrauen-')))
  users = absolutePath(join(temp, 'nutzerdaten'))
  first = absolutePath(join(temp, 'erster'))
  second = absolutePath(join(temp, 'zweiter'))
  await extension(users, 'eigen')
})
afterEach(() => rm(temp, { recursive: true, force: true }))

function loader(appData = memoryAppData().appData, over: Partial<Parameters<typeof createUserExtensions>[0]> = {}) {
  return createUserExtensions({
    files: environmentFiles,
    userFolder: users,
    appVersion: '0.1.0',
    reserved: [],
    data: jsonExtensions(appData, { error: () => {} }),
    ...over
  })
}
type Listed = Awaited<ReturnType<UserExtensions['list']>>
const of = (listed: Listed, id = 'eigen') => listed.find((one) => one.id === id)
const hashes = (listed: Listed, place = 'user') =>
  Object.fromEntries(listed.flatMap(({ id, hash, place: at }) => (hash && at === place ? [[id, hash]] : [])))
const bundle = (extensions: UserExtensions, scope?: string, id = 'eigen') =>
  extensions.respond(extensionUrl(id, 'dist/renderer.js', scope))
const mainKeys = async (extensions: UserExtensions) => (await extensions.mainParts()).map(({ key }) => key)

/** Alles, womit eine Erweiterung etwas ausliefert oder anmeldet, ist leer. */
async function expectNothing(extensions: UserExtensions, environment?: AbsolutePath) {
  expect((await bundle(extensions)).status).toBe(404)
  expect(await extensions.mainParts()).toEqual([])
  expect(extensions.readyManifests()).toEqual([])
  expect(extensions.shownManifests(environment)).toEqual([])
  expect(extensions.keyOf('eigen', environment)).toBeUndefined()
  expect(extensions.manifestOf('eigen', environment)).toBeUndefined()
}
async function trusted(extensions = loader(), environment?: AbsolutePath) {
  expect(extensions.trust(USER_DATA, hashes(await extensions.list(environment)))).toEqual({ saved: true })
  await extensions.list(environment)
  return extensions
}

describe('Ohne Vertrauen läuft nichts aus den Nutzerdaten', () => {
  it('weder Fenster-Teil noch Haupt-Teil, kein Befehl, keine Fähigkeit; mit Hash, ohne Marke beim ersten Mal', async () => {
    const extensions = loader()
    const listed = await extensions.list(first)
    expect(of(listed)).toMatchObject({ place: 'user', state: { kind: 'untrusted' }, manifest: { id: 'eigen' } })
    expect(of(listed)?.hash).toMatch(/^[0-9a-f]{64}$/)
    await expectNothing(extensions, first)
  })

  it('im App-Menü steht ihr Befehl erst nach dem Vertrauen', async () => {
    const extensions = loader()
    const menu = createUserMenu({
      extensions,
      failures: () => new Map(),
      settings: { get: (() => ({})) as never, onSet: () => () => {} },
      host: 'linux'
    })
    await extensions.list(first)
    expect(menu.commands(first, 'en')).toEqual([])
    await trusted(extensions, first)
    expect(menu.commands(first, 'en').map(({ id }) => id)).toEqual(['eigen.zaehlen'])
    menu.dispose()
  })

  it('unlesbares oder unpassendes Vertrauen gilt als keins', async () => {
    const hash = hashes(await loader().list())['eigen']!
    for (const own of [hash, [hash], { eigen: 1 }, { eigen: hash.toUpperCase() }, { eigen: { hash } }, null]) {
      const extensions = loader(memoryAppData({ [APP_FILES.extensionTrust]: { [USER_DATA]: own } }).appData)
      expect(of(await extensions.list())?.state.kind).toBe('untrusted')
      await expectNothing(extensions)
    }
    expect(of(await loader(failingAppData({ read: 'io' })).list())?.state.kind).toBe('untrusted')
  })

  it('lässt sich ihr Inhalt nicht ganz lesen, lädt sie nicht', async () => {
    const readBytes: typeof environmentFiles.readBytes = async () => ({ reason: 'too-large' }) as never
    const extensions = loader(undefined, { files: { ...environmentFiles, readBytes } })
    expect(of(await extensions.list())?.state).toEqual({ kind: 'failed', reason: 'load-failed' })
    await expectNothing(extensions)
  })
})

describe('Vertrauen für das Profil, je Kennung und Hash', () => {
  it('aus einer Umgebung gegeben, gilt es in der zweiten, nach einem Neustart und getrennt von dem der Ordner', async () => {
    await extension(inFolder(first), 'team')
    const { appData, files } = memoryAppData()
    const extensions = await trusted(loader(appData), first)
    const listed = await extensions.list(second)
    expect(of(listed)?.state).toEqual({ kind: 'ready' })
    expect(of(listed)).not.toHaveProperty('scope')
    expect((await bundle(extensions)).status).toBe(200)
    expect(of(await extensions.list(first), 'team')?.state).toEqual({ kind: 'untrusted' })
    expect(files.get(APP_FILES.extensionTrust)).toEqual({ [USER_DATA]: hashes(listed) })
    expect(of(await loader(appData).list())?.state).toEqual({ kind: 'ready' })
  })

  it('Vertrauen für einen Ordner macht dieselbe Kennung aus den Nutzerdaten nicht bereit', async () => {
    await extension(inFolder(first), 'eigen')
    const { appData } = memoryAppData()
    const extensions = loader(appData)
    extensions.trust(first, hashes(await extensions.list()))
    expect(of(await extensions.list(first))).toMatchObject({ place: 'user', state: { kind: 'untrusted' } })
    await expectNothing(extensions, first)
  })

  it('jede geänderte Datei fragt erneut; hinzugekommen: neu; die übrigen bleiben bereit', async () => {
    await extension(users, 'zweite')
    const extensions = await trusted()
    await writeFile(join(users, 'eigen', 'dist', 'teil.js'), 'export {}')
    await extension(users, 'neue')
    const listed = await extensions.list(second)
    expect(of(listed)?.state).toEqual({ kind: 'untrusted', change: 'changed' })
    expect(of(listed, 'neue')?.state).toEqual({ kind: 'untrusted', change: 'new' })
    expect(await mainKeys(extensions)).toEqual(['zweite'])
    expect((await bundle(extensions)).status).toBe(404)
  })

  it('zwischen Lesen und Laden geändert: weder Protokoll noch Host bekommen die neuen Bytes', async () => {
    const extensions = await trusted()
    await writeFile(join(users, 'eigen', 'dist', 'renderer.js'), 'export default { boese: true }')
    await writeFile(join(users, 'eigen', 'dist', 'main.js'), 'export default { boese: true }')
    expect((await bundle(extensions)).status).toBe(404)
    expect(await extensions.mainParts()).toEqual([])
  })

  it('nach der Frage geändert: Vertraut ist der gefragte Inhalt, der neue fragt', async () => {
    const extensions = loader()
    const asked = hashes(await extensions.list())
    await writeFile(join(users, 'eigen', 'dist', 'renderer.js'), 'export default { anders: true }')
    extensions.trust(USER_DATA, asked)
    expect(of(await extensions.list())?.state).toEqual({ kind: 'untrusted', change: 'changed' })
    await expectNothing(extensions)
  })
})

describe('Dieselbe Kennung an beiden Orten (Q16)', () => {
  it('die unvertraute der Nutzerdaten macht der vertrauten des Ordners keinen Platz, auch nicht umgekehrt', async () => {
    const { appData } = memoryAppData()
    const extensions = loader(appData)
    await rm(join(users, 'eigen'), { recursive: true })
    await extension(inFolder(first), 'eigen', 'export default { ordner: true }')
    extensions.trust(first, hashes(await extensions.list(first), 'folder'))
    const scope = of(await extensions.list(first))?.scope
    expect(await mainKeys(extensions)).toEqual([`eigen.${scope}`])

    await extension(users, 'eigen')
    expect(await extensions.list(first)).toMatchObject([{ place: 'user', state: { kind: 'untrusted' } }])
    await expectNothing(extensions, first)
    expect((await bundle(extensions, scope)).status).toBe(404)

    await trusted(extensions, first)
    expect(await mainKeys(extensions)).toEqual(['eigen'])
    extensions.revokeTrust(USER_DATA)
    await expectNothing(extensions, first)
  })
})

describe('Ohne Fenster', () => {
  it('der Erweiterungs-Host startet nur eine vertraute', async () => {
    const start = vi.fn(() => ({ dispose: vi.fn(), onExit: vi.fn() }))
    const { appData } = memoryAppData()
    /** Wie `minimap serve` und der Autopilot: eine Lesung ohne Umgebung, dann der Abgleich. */
    async function headless() {
      const extensions = loader(appData)
      const host = createExtensionHost({
        start,
        parts: () => extensions.mainParts(),
        isOff: () => false,
        safeMode: false,
        notify: vi.fn(),
        log: { error: vi.fn(), info: vi.fn() }
      })
      await extensions.list()
      await host.refresh()
      const parts = await host.parts()
      host.dispose()
      return { extensions, parts: parts.map(({ key }) => key) }
    }
    const { extensions, parts } = await headless()
    expect(parts).toEqual([])
    expect(start).not.toHaveBeenCalled()
    extensions.trust(USER_DATA, hashes(await extensions.list()))
    expect((await headless()).parts).toEqual(['eigen'])
    expect(start).toHaveBeenCalledOnce()
  })
})

describe('Entwicklungsordner in den Nutzerdaten (E213)', () => {
  it('ohne Frage nur, solange die Ausnahme gilt; danach fragt sie sofort, eine vertraute bleibt vertraut', async () => {
    await extension(users, 'andere')
    let on = true
    const extensions = loader(undefined, { exempt: (id, environment) => on && id === 'eigen' && !environment })
    const listed = await extensions.list()
    expect(of(listed)).toMatchObject({ state: { kind: 'ready' }, development: true })
    expect(of(listed, 'andere')?.state).toEqual({ kind: 'untrusted' })
    expect(await mainKeys(extensions)).toEqual(['eigen'])
    await writeFile(join(users, 'eigen', 'dist', 'main.js'), 'export default { neu: true }')
    expect(of(await extensions.list())?.state).toEqual({ kind: 'ready' })

    on = false
    extensions.exemptionChanged()
    await expectNothing(extensions)
    expect(of(await extensions.list())).toMatchObject({ state: { kind: 'untrusted' } })
    expect(of(await extensions.list())).not.toHaveProperty('development')
  })

  it('eine Lesung, die mit der alten Ausnahme begann, macht nichts mehr bereit', async () => {
    let on = true
    let reading = () => {}
    const waits = new Promise<void>((done) => (reading = done))
    let release = () => {}
    const gate = new Promise<void>((done) => (release = done))
    const readBytes: typeof environmentFiles.readBytes = async (...args) => {
      reading()
      await gate
      return environmentFiles.readBytes(...args)
    }
    const extensions = loader(undefined, { files: { ...environmentFiles, readBytes }, exempt: () => on })
    const listing = extensions.list()
    await waits
    on = false
    extensions.exemptionChanged()
    release()
    expect(of(await listing)?.state).toEqual({ kind: 'untrusted' })
    await expectNothing(extensions)
  })
})

describe('Zurücknehmen', () => {
  it('sofort liefert niemand mehr etwas; das Vertrauen der Ordner bleibt', async () => {
    await extension(inFolder(first), 'team')
    const { appData, files } = memoryAppData()
    const extensions = await trusted(loader(appData), first)
    const folder = hashes(await extensions.list(first), 'folder')
    extensions.trust(first, folder)
    expect(extensions.revokeTrust(USER_DATA)).toEqual({ saved: true })
    expect((await bundle(extensions)).status).toBe(404)
    expect(files.get(APP_FILES.extensionTrust)).toEqual({ [first]: folder })
    const listed = await extensions.list(first)
    expect(of(listed)?.state).toEqual({ kind: 'untrusted' })
    expect(of(listed, 'team')?.state).toEqual({ kind: 'ready' })
  })

  it('eine Lesung, die vor dem Zurücknehmen begann, schreibt ihren alten Stand nicht zurück', async () => {
    let held = false
    let release = () => {}
    const gate = new Promise<void>((done) => (release = done))
    const readBytes = vi.fn<typeof environmentFiles.readBytes>(async (...args) => {
      if (held) await gate
      return environmentFiles.readBytes(...args)
    })
    const extensions = await trusted(loader(undefined, { files: { ...environmentFiles, readBytes } }))
    // Ein neuer Stempel, derselbe Inhalt: Die Lesung rechnet den Hash noch einmal und wartet dabei.
    await writeFile(join(users, 'eigen', 'dist', 'main.js'), 'export default {}')
    readBytes.mockClear()
    held = true
    const listing = extensions.list()
    await vi.waitFor(() => expect(readBytes).toHaveBeenCalled())
    extensions.revokeTrust(USER_DATA)
    release()
    expect(of(await listing)?.state).toEqual({ kind: 'untrusted' })
    await expectNothing(extensions)
  })

  it('lässt es sich nicht speichern, läuft sie weiter', async () => {
    const { appData } = memoryAppData()
    const extensions = await trusted(loader(appData))
    vi.mocked(appData.update).mockReturnValueOnce({ ok: false, reason: 'io' })
    expect(extensions.revokeTrust(USER_DATA)).toEqual({ reason: 'failed' })
    expect((await bundle(extensions)).status).toBe(200)
    expect(await mainKeys(extensions)).toEqual(['eigen'])
  })
})

describe('Ein Profil aus der Zeit davor', () => {
  it('fragt nach der installierten; Einstellungen, Daten und das Vertrauen der Ordner bleiben', async () => {
    const old = {
      [APP_FILES.extensionTrust]: { [first]: { team: 'a'.repeat(64) } },
      'extension-data/eigen/settings.json': { settings: { grenze: 3 } },
      'extension-data/eigen/data.json': { data: { stand: 7 } }
    } as const
    const { appData, files } = memoryAppData(old)
    const profile = jsonExtensions(appData, { error: () => {} })
    const code = () => readFile(join(users, 'eigen', 'dist', 'main.js'), 'utf8')
    const before = await code()
    const extensions = loader(appData)
    expect(of(await extensions.list())?.state).toEqual({ kind: 'untrusted' })
    await expectNothing(extensions)
    expect(Object.fromEntries(files)).toEqual(old)
    await trusted(extensions)
    expect(await mainKeys(extensions)).toEqual(['eigen'])
    expect(files.get('extension-data/eigen/settings.json')).toEqual({ settings: { grenze: 3 } })
    expect(profile.loadData('eigen')).toEqual({ data: { stand: 7 } })
    expect(profile.trusted(first)).toEqual({ team: 'a'.repeat(64) })
    expect(await code()).toBe(before)
  })
})
