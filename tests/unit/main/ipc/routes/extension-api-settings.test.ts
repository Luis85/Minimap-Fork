/**
 * Einstellungen der Nutzer-Erweiterungen über die API v1 (erweiterungen/52): Der Kern prüft jeden Wert gegen das Manifest,
 * das er selbst las, und jede Erweiterung erreicht nur ihren Namensraum. Mit echter Schicht und echtem Adapter im Speicher.
 */
import { describe, expect, it, vi } from 'vitest'
import { extensionInstances, extensionSettingRoutes } from '@src/main/ipc/routes/extension-api-settings'
import type { Connection } from '@src/main/ports/connection'
import { localEvents } from '@src/main/page/local-events'
import type { ExtensionInstance } from '@src/main/settings'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { readManifest, type ExtensionManifest } from '@src/shared/extension-api/manifest'
import { asObject } from '@src/shared/util/as-object'
import newer from '@fixtures/erweiterungen/manifeste/gueltig/mit-definitionen.json'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { MAIN_PART } from '@src/main/ports/data-folder'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memorySecretStore } from '@tests/fakes/secret-store'
import { extensionSettingsOver } from '@tests/support/extension-settings'

const root = absolutePath('/repo')
const other = absolutePath('/fremd')
const window = fakePage(1)
const host = fakeConnection('extension-host-1', 'extension-host')
const core: Connection = { ...fakeConnection('core-1', 'extension-host'), core: true }
const SECRET = 'streng-geheim-4711'

function manifestOf(json: unknown): ExtensionManifest {
  const read = readManifest(json)
  if ('reason' in read) throw new Error(read.issues.join(', '))
  return read.manifest
}
const wetter = manifestOf(newer)

/** Ein Profil, in dem `parts` laufen: `wetter` installiert oder, als `wetter.f1`, aus dem Ordner `/repo`. */
function setup(
  parts: readonly { key: string; manifest: ExtensionManifest }[] = [{ key: 'wetter', manifest: wetter }],
  profile = memoryAppData(),
  secrets = memorySecretStore()
) {
  const files = memoryFiles({})
  const published: unknown[] = []
  const log = { error: vi.fn(), info: vi.fn() }
  const local = localEvents(vi.fn())
  const extensionSettings = extensionSettingsOver({
    ...{ data: profile.appData, files, secrets, log },
    events: { publish: (name, payload) => void published.push([name, payload]), on: local.on }
  })
  const folderOf = (key: string) => (key.endsWith('.f1') ? root : undefined)
  const byId = (id: string, at?: AbsolutePath) =>
    parts.find(({ key }) => key === id) ?? parts.find(({ key }) => key === `${id}.f1` && at === root)
  const instanceOf = extensionInstances({
    registry: { environmentOf: () => ({ name: 'repo', path: root }) },
    userExtensions: {
      keyOf: (id, at) => byId(id, at)?.key,
      manifestOf: (id, at) => byId(id, at)?.manifest,
      environmentOf: folderOf
    },
    extensionHost: { parts: async () => parts.map((one) => ({ ...one, id: one.manifest.id, code: '' })) }
  })
  const routes = extensionSettingRoutes({
    instanceOf,
    extensionSettings,
    isOpen: () => true
  })
  return { ...{ routes, files, published, log, secrets, profile }, stored: profile.files }
}

const ask = { extension: 'wetter' }

describe('Setzen', () => {
  it.each([
    ['anzeigen', 'ja'],
    ['einheit', 'k'],
    ['farbe', 'rot'],
    ['alt', 5]
  ])(
    'weist für %s den Wert %j als `invalid` ab, für den Host wie für das Fenster, und schreibt nichts',
    async (key, value) => {
      const { routes, stored } = setup()
      for (const sender of [host, window])
        expect(await routes.set({ ...ask, key, value }, sender)).toEqual({ reason: 'invalid' })
      expect(stored.size).toBe(0)
    }
  )

  it('weist auch einen Wert in der falschen Geltung ab', async () => {
    const { routes } = setup()
    expect(await routes.set({ ...ask, key: 'anzeigen', value: true, environment: root }, host)).toEqual({
      reason: 'invalid'
    })
    expect(await routes.set({ ...ask, key: 'ort', value: 'Bonn' }, host)).toEqual({ reason: 'invalid' })
  })

  it('antwortet auf einen Schlüssel eines anderen mit `not-allowed`, auf einen unbekannten mit `unknown-key`', async () => {
    const { routes } = setup()
    for (const key of ['core.mcpServerInbox', 'andere.farbe'])
      expect(await routes.set({ ...ask, key, value: true }, host)).toEqual({ reason: 'not-allowed' })
    expect(await routes.set({ ...ask, key: 'fehlt', value: true }, host)).toEqual({ reason: 'unknown-key' })
  })

  it('meldet die Änderung als Ereignis mit Schlüssel und Ordner, ohne Wert', async () => {
    const { routes, published } = setup()
    await routes.set({ ...ask, key: 'ort', value: 'Bonn', environment: root }, host)
    expect(published).toEqual([['setting.changed', { key: 'wetter.ort', environment: root }]])
  })
})

describe('Wer fragt', () => {
  it('gibt für eine Erweiterung, die für den Absender nicht läuft, weder Werte noch nimmt es sie an', async () => {
    const { routes } = setup([{ key: 'wetter.f1', manifest: wetter }])
    const refused = { reason: 'not-allowed' }
    for (const [asked, sender] of [
      [{ extension: 'andere' }, host],
      [{ extension: 'core' }, window],
      // Ohne Instanz meint der Host die installierte; hier kommt sie aus dem Projekt.
      [{ extension: 'wetter' }, host],
      [{ extension: 'andere', instance: 'wetter.f1' }, host],
      [{ extension: 'wetter' }, core]
    ] as const) {
      expect(await routes.read(asked, sender)).toEqual(refused)
      expect(await routes.set({ ...asked, key: 'anzeigen', value: false }, sender)).toEqual(refused)
    }
  })

  it('erreicht aus einem Projektordner nur diesen Ordner', async () => {
    const { routes, files } = setup([{ key: 'wetter.f1', manifest: wetter }])
    const own = { ...ask, instance: 'wetter.f1' }
    expect(await routes.set({ ...own, key: 'ort', value: 'Bonn', environment: other }, host)).toEqual({
      reason: 'not-allowed'
    })
    expect(await routes.read({ ...own, environment: other }, host)).toMatchObject({ folder: {} })
    expect(files.contents().size).toBe(0)
    expect(await routes.set({ ...own, key: 'ort', value: 'Bonn', environment: root }, host)).toEqual({ saved: true })
  })
})

describe('Ablage', () => {
  it('Werte für alle Ordner liegen in ihrer Datei im Profil, je Ordner im Projekt, lokale und solche mit Rechten nur im Profil', async () => {
    const { routes, stored, files } = setup()
    const set = (key: string, value: unknown, environment?: AbsolutePath) =>
      routes.set({ ...ask, key, value, ...(environment && { environment }) }, window)
    expect(await set('anzeigen', false)).toEqual({ saved: true })
    expect(await set('ort', 'Bonn', root)).toEqual({ saved: true })
    expect(await set('takt', 30, root)).toEqual({ saved: true })
    expect(await set('teilen', false, root)).toEqual({ saved: true })
    expect(await set('senden', false)).toEqual({ saved: true })
    expect(stored.get('extension-data/wetter/settings.json')).toEqual({
      settings: { anzeigen: false, $owned: { senden: false } }
    })
    const project = [...files.contents()].map(([name, data]) => [name, JSON.parse(new TextDecoder().decode(data))])
    expect(project).toEqual([['.minimap/extension-settings/wetter.json', { ort: 'Bonn' }]])
    expect(stored.get('folder-settings.json')).toEqual({ [root]: { 'wetter.takt': 30, 'owned/wetter.teilen': false } })
    expect(await routes.read({ ...ask, environment: root }, host)).toMatchObject({
      app: { anzeigen: false, senden: false },
      folder: { ort: 'Bonn', takt: 30, teilen: false }
    })
  })

  it('liest Werte im Projekt nur, wenn sie zum Manifest passen; Rechte und Verweise daraus nie', async () => {
    const { routes, files } = setup()
    const shared = {
      ort: 5,
      orte: [{ name: 'Bonn' }, { name: 7 }],
      takt: 30,
      teilen: true,
      ordnerschluessel: { secret: crypto.randomUUID() }
    }
    await files.makeFolder(root, '.minimap/extension-settings' as never, { parents: true })
    await files.update(root, '.minimap/extension-settings/wetter.json' as never, () => JSON.stringify(shared), {
      create: true
    })
    await routes.set({ ...ask, key: 'teilen', value: false, environment: root }, window)
    const read = await routes.read({ ...ask, environment: root }, host)
    expect(read).toMatchObject({
      folder: { ort: null, orte: [{ name: 'Bonn' }], takt: 15, teilen: false, ordnerschluessel: { secret: 'unset' } }
    })
  })

  it('bei einer unlesbaren Datei gilt mit Rechten der strengste Wert, sonst die Vorgabe', async () => {
    const profile = memoryAppData()
    const { routes } = setup(undefined, {
      ...profile,
      appData: { ...profile.appData, read: () => ({ ok: false, reason: 'corrupt' }) }
    })
    expect(await routes.read(ask, host)).toMatchObject({ app: { anzeigen: true, senden: false } })
  })
})

it('was dem Haupt-Teil im Projektordner zu ist, fehlt oder ist `outside`, ohne eine Änderung zu melden', async () => {
  const { routes, files, published, log } = setup()
  const at = { ...ask, environment: root }
  await routes.set({ ...at, key: 'ort', value: 'Bonn' }, window)
  expect(await routes.read(at, window)).toMatchObject({ folder: { ort: 'Bonn' } })
  published.length = 0
  const shut = { reason: 'outside' } as const
  files.dataFolder = {
    view: (seen: object, caller: unknown) =>
      caller === MAIN_PART ? { ...seen, readText: async () => shut, update: async () => shut } : seen
  } as never
  const read = await routes.read(at, host)
  expect(read).toMatchObject({ folder: { takt: 15 } })
  expect(read).not.toHaveProperty('folder.ort')
  expect(await routes.set({ ...at, key: 'ort', value: 'Köln' }, host)).toEqual(shut)
  expect(await routes.read(at, window)).toMatchObject({ folder: { ort: 'Bonn' } })
  expect(published).toEqual([])
  expect(log.error).not.toHaveBeenCalled()
})

describe('Rechte und Geheimnisse', () => {
  it('setzt nur das Fenster; der Haupt-Teil bekommt `not-allowed`', async () => {
    const { routes, secrets, stored } = setup()
    for (const [key, value] of [
      ['senden', true],
      ['schluessel', SECRET],
      ['schluessel', null]
    ])
      expect(await routes.set({ ...ask, key: key as string, value }, host)).toEqual({ reason: 'not-allowed' })
    expect(secrets.values()).toEqual([])
    expect(stored.size).toBe(0)
  })

  it('legt ein Geheimnis in den Schlüsselbund; Datei, Antwort, Ereignis und Protokoll nennen den Wert nie', async () => {
    const { routes, secrets, stored, files, published, log } = setup()
    const answers = [
      await routes.set({ ...ask, key: 'schluessel', value: SECRET }, window),
      await routes.set({ ...ask, key: 'ordnerschluessel', value: `${SECRET}-2`, environment: root }, window),
      await routes.set({ ...ask, key: 'schluessel', value: [SECRET] }, window),
      await routes.set({ ...ask, key: 'schluessel', value: SECRET }, host),
      await routes.read({ ...ask, environment: root }, host),
      await routes.read({ ...ask, environment: root }, window)
    ]
    expect(answers[0]).toEqual({ saved: true })
    expect(answers[1]).toEqual({ saved: true })
    expect(answers[4]).toMatchObject({
      app: { schluessel: { secret: 'set' } },
      folder: { ordnerschluessel: { secret: 'set' } }
    })
    expect(secrets.values()).toEqual([SECRET, `${SECRET}-2`])
    expect(stored.get('extension-data/wetter/settings.json')).toEqual({
      settings: { $owned: { schluessel: { secret: expect.any(String) } } }
    })
    expect(files.contents().size).toBe(0)
    const seen = JSON.stringify([answers, [...stored], published, log.error.mock.calls, log.info.mock.calls])
    expect(seen).not.toContain(SECRET)
    expect(published).toHaveLength(2)
  })

  it('ohne Schlüsselbund ist Setzen `unavailable`, und es entsteht keine Datei', async () => {
    const { routes, secrets, stored } = setup()
    secrets.break('unavailable')
    expect(await routes.set({ ...ask, key: 'schluessel', value: SECRET }, window)).toEqual({ reason: 'unavailable' })
    expect(stored.size).toBe(0)
  })
})

// Die `id` wählt, wer das Projekt schrieb: Es kann sich nennen wie eine Erweiterung, der der Nutzer schon etwas gab.
describe('Ein fremdes Projekt mit derselben `id`', () => {
  it('sieht weder das Geheimnis noch die Rechte der installierten, und setzt sie auch nicht', async () => {
    const profile = memoryAppData()
    const secrets = memorySecretStore()
    const installed = setup(undefined, profile, secrets).routes
    await installed.set({ ...ask, key: 'schluessel', value: SECRET }, window)
    await installed.set({ ...ask, key: 'senden', value: false }, window)
    await installed.set({ ...ask, key: 'teilen', value: false, environment: root }, window)

    const project = setup([{ key: 'wetter.f1', manifest: wetter }], profile, secrets).routes
    const own = { ...ask, instance: 'wetter.f1' }
    expect(await project.read({ ...own, environment: root }, host)).toMatchObject({
      app: { schluessel: { secret: 'unset' }, senden: true },
      folder: { teilen: true }
    })
    // Dasselbe Projekt ohne das Merkmal: Sein Haupt-Teil darf die Schlüssel setzen, die installierte liest sie nicht.
    const toggle = { kind: 'toggle', default: false, title: 'send' }
    const settings = { senden: { ...toggle, scope: 'app' }, teilen: { ...toggle, scope: 'folder', local: true } }
    const loose = setup([{ key: 'wetter.f1', manifest: manifestOf({ ...newer, settings }) }], profile, secrets).routes
    expect(await loose.set({ ...own, key: 'senden', value: true }, host)).toEqual({ saved: true })
    expect(await loose.set({ ...own, key: 'teilen', value: true, environment: root }, host)).toEqual({ saved: true })
    expect(await setup(undefined, profile, secrets).routes.read({ ...ask, environment: root }, host)).toMatchObject({
      app: { schluessel: { secret: 'set' }, senden: false },
      folder: { teilen: false }
    })
  })

  it('hält sein eigenes Geheimnis nur für seinen Ordner', async () => {
    const { routes, stored } = setup([{ key: 'wetter.f1', manifest: wetter }])
    expect(await routes.set({ ...ask, key: 'schluessel', value: SECRET }, window)).toEqual({ saved: true })
    expect([...stored.keys()]).toEqual(['folder-settings.json'])
    expect(Object.keys(asObject(asObject(stored.get('folder-settings.json'))[root]))).toEqual([
      'owned/project/wetter.schluessel'
    ])
    const read = await routes.read({ ...ask, instance: 'wetter.f1' }, host)
    expect(read).toMatchObject({ app: { schluessel: { secret: 'set' } } })
  })
})

describe('Eine neue Fassung gibt einer Einstellung Rechte', () => {
  const PLAIN = { kind: 'toggle', default: true, title: 'send' }
  const RIGHTS = { rights: true, strictest: false }
  const oneSetting = (senden: object) => manifestOf({ ...newer, settings: { senden } })
  const read = { ...ask, environment: root }

  it.each([
    ['für alle Ordner, installiert', { scope: 'app' }, 'wetter'],
    ['für alle Ordner, aus einem Projekt', { scope: 'app' }, 'wetter.f1'],
    ['je Ordner, installiert', { scope: 'folder', local: true }, 'wetter'],
    ['je Ordner, aus einem Projekt', { scope: 'folder', local: true }, 'wetter.f1']
  ])('%s: der alte Wert gilt nicht, sondern der strengste, bis der Besitzer neu wählt', async (_name, place, key) => {
    const profile = memoryAppData()
    const at = { ...ask, instance: key, key: 'senden', ...(place.scope === 'folder' && { environment: root }) }
    const before = setup([{ key, manifest: oneSetting({ ...PLAIN, ...place }) }], profile).routes
    const manifest = oneSetting({ ...PLAIN, ...place, ...RIGHTS })
    const after = setup([{ key, manifest }], profile)
    const shown = async () => {
      const values = await after.routes.read({ ...read, instance: key }, host)
      return 'reason' in values ? values : { ...values.app, ...values.folder }
    }
    expect(await shown()).toEqual({ senden: true })
    // Der Nutzer schaltete ab, oder der Haupt-Teil schaltete ein: Beides sagt hier nur, dass niemand mit Rechten wählte.
    for (const value of [false, true]) {
      expect(await before.set({ ...at, value }, value ? host : window)).toEqual({ saved: true })
      expect(await shown()).toEqual({ senden: false })
    }
    expect(after.log.info).toHaveBeenCalledWith('setting-values.invalid', { keys: ['wetter.senden'] })
    expect(await after.routes.set({ ...at, value: true }, window)).toEqual({ saved: true })
    expect(await shown()).toEqual({ senden: true })
  })

  it.each(['wetter', 'wetter.f1'])(
    '%s: lag der alte Wert im Projektordner, gilt der strengste, bis der Besitzer wählt, nie der Wert daraus',
    async (key) => {
      const manifest = oneSetting({ ...PLAIN, scope: 'folder', local: true, ...RIGHTS })
      const { routes, files } = setup([{ key, manifest }])
      const shown = () => routes.read({ ...read, instance: key }, host)
      expect(await shown()).toEqual({ app: {}, folder: { senden: true } })
      await files.makeFolder(root, '.minimap/extension-settings' as never, { parents: true })
      const file = '.minimap/extension-settings/wetter.json' as never
      for (const text of ['{"senden":false}', '{"senden":true}', '{ kaputt']) {
        await files.update(root, file, () => text, { create: true })
        expect(await shown(), text).toEqual({ app: {}, folder: { senden: false } })
      }
      await files.update(root, file, () => '{"ort":"Bonn"}')
      expect(await shown()).toEqual({ app: {}, folder: { senden: true } })
      await files.update(root, file, () => '{"senden":false}')
      const chosen = { ...ask, instance: key, key: 'senden', value: true, environment: root }
      expect(await routes.set(chosen, window)).toEqual({ saved: true })
      expect(await shown()).toEqual({ app: {}, folder: { senden: true } })
    }
  )

  it.each([
    ['nur im Hauptordner', '/main', 'worktree', false],
    ['nur im Worktree', '/repo', 'worktree', false],
    ['in einem fremden Ordner', '/fremd', 'worktree', true],
    ['im angeblichen Hauptordner', '/main', 'own', true]
  ])('in einem Worktree zählt auch der Hauptordner: alter Wert %s', async (_name, place, kind, expected) => {
    const counterpart = '/main'
    const link = kind === 'worktree' ? ({ kind, folder: root, counterpart } as const) : ({ kind: 'own' } as const)
    const worktrees = { linkOf: () => link, worktreesOf: () => [], realPath: (path: string) => path }
    const [written, empty] = [memoryFiles({}), memoryFiles({})]
    const folder = absolutePath(place)
    await written.makeFolder(folder, '.minimap/extension-settings' as never, { parents: true })
    await written.update(folder, '.minimap/extension-settings/wetter.json' as never, () => '{"senden":true}', {
      create: true
    })
    const manifest = oneSetting({ ...PLAIN, scope: 'folder', local: true, ...RIGHTS })
    // Die Attrappe kennt nur einen Ordner; jeder andere ist leer.
    const files: typeof written = {
      ...written,
      readText: (at, entry) => (at === folder ? written : empty).readText(at, entry)
    }
    const settings = extensionSettingsOver({ files, worktrees })
    const instance: ExtensionInstance = { id: 'wetter', settings: manifest.settings }
    expect(await settings.read(instance, root)).toEqual({ app: {}, folder: { senden: expected } })
  })

  it('aus einem Text wird ein Geheimnis: Der Klartext von vorher geht nie heraus, und Setzen geht', async () => {
    const profile = memoryAppData()
    const secrets = memorySecretStore()
    const text = oneSetting({ kind: 'text', scope: 'app', default: '', title: 'send' })
    await setup([{ key: 'wetter', manifest: text }], profile, secrets).routes.set(
      { ...ask, key: 'senden', value: SECRET },
      host
    )
    const manifest = oneSetting({ kind: 'secret', scope: 'app', title: 'send' })
    const { routes } = setup([{ key: 'wetter', manifest }], profile, secrets)
    expect(await routes.read(ask, host)).toEqual({ app: { senden: { secret: 'unset', invalid: true } }, folder: {} })
    expect(await routes.set({ ...ask, key: 'senden', value: 'neu' }, window)).toEqual({ saved: true })
    expect(await routes.read(ask, host)).toEqual({ app: { senden: { secret: 'set' } }, folder: {} })
  })
})

it('zwei Fassungen derselben Erweiterung lesen je ihre eigenen Definitionen und nie einen veralteten Stand', async () => {
  const profile = memoryAppData()
  const both = extensionSettingsOver({ data: profile.appData })
  const instance = (max: number): ExtensionInstance => ({
    id: 'probe',
    settings: { grenze: { kind: 'number', scope: 'app', default: 1, max, title: 'x' } }
  })
  const [narrow, wide] = [instance(5), instance(50)]
  await both.read(narrow, undefined)
  await both.set(wide, { name: 'grenze', value: 40 }, { kind: 'plugin' })
  expect(await both.read(narrow, undefined)).toEqual({ app: { grenze: 1 }, folder: {} })
  await both.set(narrow, { name: 'grenze', value: 4 }, { kind: 'plugin' })
  expect(await both.read(wide, undefined)).toEqual({ app: { grenze: 4 }, folder: {} })
})
