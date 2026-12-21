import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
/**
 * Das Gateway der Werkzeuge „extensions“ im Kern (erweiterungen/17, Q35, Q36): Grants je Erweiterung mit Dateien
 * unter den Nutzerdaten, Token je Lauf, `extension_status` und `reload_extension` nur im Entwicklungsordner, über
 * Liste und Aufsicht des Erweiterungs-Hosts. Vertrauen setzt das Gateway nie.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath, eventIdOf, type AbsolutePath } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import type { UserExtension } from '@src/shared/extension-api/discover'
import type { ExtensionManifest } from '@src/shared/extension-api/manifest'
import { createExtensionTools } from '@src/main/ipc/plugins/extension-tools'
import { pluginEventCatalog } from '@src/main/ipc/plugins/plugin-events'
import { memoryJournal } from '@tests/fakes/event-journal'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { fakeStudioToolHost } from '@tests/fakes/studio-tool-host'

const environment = absolutePath('/projekt')
/** Der Entwicklungsordner: genau der Ordner der einen Erweiterung (erweiterungen/13). */
const zaehler = absolutePath('/projekt/.minimap/extensions/zaehler')
const extensionFolder = '/projekt/.minimap/extensions/zaehler'

const manifest = {
  id: 'zaehler',
  name: 'Zähler',
  version: '0.1.0',
  minAppVersion: '0.1.0',
  contributes: { commands: {}, pages: {}, paneKinds: {} },
  provides: [],
  uses: [],
  settings: {},
  events: { gezaehlt: { title: 'counted', payload: { art: { type: 'choice', options: ['ticket'] } } } },
  intercepts: {},
  messages: { en: { counted: 'Counted' } }
} as ExtensionManifest

function setup(options: { development?: AbsolutePath; listed?: UserExtension[] } = {}) {
  const host = fakeStudioToolHost()
  const { appData } = memoryAppData()
  const listed: UserExtension[] = options.listed ?? [{ id: 'zaehler', place: 'folder', state: { kind: 'ready' } }]
  const list = vi.fn(async (_environment?: AbsolutePath) => listed)
  const refresh = vi.fn(async () => {})
  const forget = vi.fn()
  const reloaded = vi.fn()
  let tokens = 0
  const tools = createExtensionTools({
    host,
    extensionProfile: jsonExtensions(appData, { error: () => {} }),
    userFolder: absolutePath('/daten/extensions'),
    extensions: { list, readyManifests: () => [manifest] },
    supervisor: { failures: () => new Map([['kaputt', 'crashed' as const]]), refresh, forget },
    developmentFolder: () => options.development,
    reloaded,
    platform: 'posix',
    token: () => `token-${++tokens}`
  })
  const ask = async (message: object) => host.connect().send(message)
  return { host, appData, tools, list, refresh, forget, reloaded, ask }
}

const grantOf = (host: ReturnType<typeof fakeStudioToolHost>, key: string) =>
  JSON.parse(host.configs.get(`${key}-grant`) ?? '{}') as { address?: string; token?: string }

describe('Grant je Erweiterung (erweiterungen/17)', () => {
  it('schreibt die Datei für --mcp-config mit Ordner und Grant, nur unter den Nutzerdaten', async () => {
    const { host, tools } = setup()

    const started = await tools.start(environment, { id: 'zaehler', place: 'folder' })

    expect(started?.config).toMatch(/^\/daten\/studio-tool\/ext-[a-z0-9]+\.json$/)
    const key = [...host.configs.keys()].find((name) => !name.endsWith('-grant'))!
    const config = JSON.parse(host.configs.get(key)!) as { mcpServers: Record<string, { env: Record<string, string> }> }
    expect(Object.keys(config.mcpServers)).toEqual(['extensions'])
    expect(config.mcpServers['extensions']?.env).toMatchObject({
      MINIMAP_EXTENSION_FOLDER: extensionFolder,
      MINIMAP_EXTENSION_GRANT: `/daten/studio-tool/${key}-grant.json`
    })
    expect(grantOf(host, key)).toEqual({ address: 'fake-pipe', token: 'token-1' })
  })

  it('legt eine Erweiterung der Nutzerdaten in deren Ordner', async () => {
    const { host, tools } = setup()
    await tools.start(environment, { id: 'zaehler', place: 'user' })
    const key = [...host.configs.keys()].find((name) => !name.endsWith('-grant'))!
    expect(host.configs.get(key)).toContain('"MINIMAP_EXTENSION_FOLDER": "/daten/extensions/zaehler"')
  })

  it('setzt den Ordner nach den Pfadregeln von platform zusammen, nicht nach denen des Rechners (Windows)', async () => {
    const host = fakeStudioToolHost()
    const tools = createExtensionTools({
      host,
      extensionProfile: jsonExtensions(memoryAppData().appData, { error: () => {} }),
      userFolder: absolutePath('C:\\Daten\\extensions'),
      extensions: { list: async () => [], readyManifests: () => [] },
      supervisor: { failures: () => new Map(), refresh: async () => {}, forget: () => {} },
      developmentFolder: () => undefined,
      platform: 'win32'
    })
    await tools.start(absolutePath('C:\\projekt'), { id: 'zaehler', place: 'user' })
    const key = [...host.configs.keys()].find((name) => !name.endsWith('-grant'))!
    const config = JSON.parse(host.configs.get(key)!) as { mcpServers: Record<string, { env: Record<string, string> }> }
    expect(config.mcpServers['extensions']?.env['MINIMAP_EXTENSION_FOLDER']).toBe('C:\\Daten\\extensions\\zaehler')
  })

  it('ohne Befehl für den MCP-Prozess (ausgeliefertes Paket) gibt es keinen Grant', async () => {
    const host = { ...fakeStudioToolHost(), server: undefined }
    const tools = createExtensionTools({
      host,
      extensionProfile: jsonExtensions(fakeAppData(), { error: () => {} }),
      userFolder: absolutePath('/daten/extensions'),
      extensions: { list: async () => [], readyManifests: () => [] },
      supervisor: { failures: () => new Map(), refresh: async () => {}, forget: () => {} },
      developmentFolder: () => undefined,
      platform: 'posix'
    })
    expect(await tools.start(environment, { id: 'zaehler', place: 'folder' })).toBeUndefined()
    expect(host.configs.size).toBe(0)
  })

  it('nach einem Neustart der App bekommt jeder gespeicherte Grant ein neues Token', async () => {
    const first = setup()
    await first.tools.start(environment, { id: 'zaehler', place: 'folder' })
    const key = [...first.host.configs.keys()].find((name) => !name.endsWith('-grant'))!
    const host = fakeStudioToolHost()
    const again = createExtensionTools({
      host,
      extensionProfile: jsonExtensions(first.appData, { error: () => {} }),
      userFolder: absolutePath('/daten/extensions'),
      extensions: { list: async () => [], readyManifests: () => [] },
      supervisor: { failures: () => new Map(), refresh: async () => {}, forget: () => {} },
      developmentFolder: () => undefined,
      platform: 'posix',
      token: () => 'neu'
    })
    await again.resume()
    expect(grantOf(host, key).token).toBe('neu')
    expect(await host.connect().send({ token: 'token-1', op: 'status' })).toEqual({ reason: 'not-granted' })
  })
})

describe('Fragen an das Gateway (erweiterungen/17)', () => {
  it('ein unbekanntes Token oder eine kaputte Frage bekommt nichts', async () => {
    const { tools, ask } = setup({ development: zaehler })
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await ask({ token: 'fremd', op: 'status' })).toEqual({ reason: 'not-granted' })
    expect(await ask({ op: 'trust' })).toEqual({ reason: 'invalid-input' })
  })

  it.each([
    ['anderswo', absolutePath('/anderswo')],
    ['der Ordner der Umgebung', environment],
    ['der Ordner aller Erweiterungen', absolutePath('/projekt/.minimap/extensions')]
  ])('Status und Neuladen nur, wenn der Entwicklungsordner genau ihr Ordner ist, nicht %s', async (_, development) => {
    const { tools, ask, refresh } = setup({ development })
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await ask({ token: 'token-1', op: 'status' })).toEqual({ reason: 'not-development-folder' })
    expect(await ask({ token: 'token-1', op: 'reload' })).toEqual({ reason: 'not-development-folder' })
    expect(refresh).not.toHaveBeenCalled()
  })

  it('Status als Wort aus der Liste der App, mit Grund der Aufsicht', async () => {
    const { tools, ask, list } = setup({
      development: zaehler,
      listed: [
        { id: 'zaehler', place: 'folder', state: { kind: 'untrusted', change: 'changed' } },
        { id: 'zaehler', place: 'user', state: { kind: 'ready' } }
      ]
    })
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await ask({ token: 'token-1', op: 'status' })).toEqual({
      ok: true,
      result: { id: 'zaehler', place: 'folder', state: { kind: 'untrusted', change: 'changed' } }
    })
    expect(list).toHaveBeenCalledWith(environment, { remember: false })
  })

  it('eine abgestürzte Erweiterung steht als fehlgeschlagen mit Grund; eine fehlende als not-found', async () => {
    const crashed = setup({
      development: absolutePath('/daten/extensions/kaputt'),
      listed: [{ id: 'kaputt', place: 'user', state: { kind: 'ready' } }]
    })
    await crashed.tools.start(environment, { id: 'kaputt', place: 'user' })
    expect(await crashed.ask({ token: 'token-1', op: 'status' })).toEqual({
      ok: true,
      result: { id: 'kaputt', place: 'user', state: { kind: 'failed', reason: 'crashed' } }
    })
    const absent = setup({ development: zaehler, listed: [] })
    await absent.tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await absent.ask({ token: 'token-1', op: 'status' })).toEqual({ reason: 'not-found' })
  })

  it('Neuladen liest die Liste neu, gleicht den Erweiterungs-Host ab und sagt es den Fenstern (erweiterungen/13)', async () => {
    const { tools, ask, list, refresh, forget, reloaded } = setup({ development: zaehler })
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await ask({ token: 'token-1', op: 'reload' })).toMatchObject({ ok: true, result: { id: 'zaehler' } })
    expect(list).toHaveBeenCalled()
    expect(refresh).toHaveBeenCalledOnce()
    expect(reloaded).toHaveBeenCalledWith('zaehler')
    expect(forget).toHaveBeenCalledWith('zaehler')
  })

  it('außerhalb des Entwicklungsordners erfährt kein Fenster etwas', async () => {
    const { tools, ask, reloaded } = setup()
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await ask({ token: 'token-1', op: 'reload' })).toEqual({ reason: 'not-development-folder' })
    expect(reloaded).not.toHaveBeenCalled()
  })

  it('die Ereignisse laufender Erweiterungen kommen als Daten, ohne Entwicklungsordner', async () => {
    const { tools, ask } = setup()
    await tools.start(environment, { id: 'zaehler', place: 'folder' })
    const answer = (await ask({ token: 'token-1', op: 'events' })) as { ok: true; result: { name: string }[] }
    expect(answer.result.map(({ name }) => name)).toEqual(['ext.zaehler.gezaehlt'])
  })
})

describe('events_since: nachlesen nach einem Cursor, nur zum Lesen (architecture/126)', () => {
  const at = Date.UTC(2026, 11, 20, 10)
  const event = (n: number, name: string, payload: object): CoreEvent => ({ name, id: eventIdOf('b1', n), at, payload })
  const project = '/projects/demo'
  const events = [
    event(1, 'environment.opened', { environment: project }),
    event(2, 'git.status-changed', { environment: project, checkout: '', state: 'changes' }),
    event(3, 'ticket.created', { environment: project, ticket: 'a.md' }),
    event(4, 'ticket.created', { environment: '/projects/other', ticket: 'b.md' }),
    event(5, 'ext.zaehler.gezaehlt', { art: 'ticket' })
  ]

  /** Wie `routeAll` den Werkzeugen das Journal gibt: mit dem Katalog zur Laufzeit; `git` ist abgeschaltet. */
  async function connected() {
    const made = setup()
    const journal = memoryJournal()
    for (const one of events) journal.deliver(one)
    const plugins = pluginEventCatalog((id) => id !== 'git')
    made.tools.connectEvents((cursor, keep) => journal.since(cursor, (one) => plugins.accepts(one) && keep(one)))
    await made.tools.start(environment, { id: 'zaehler', place: 'folder' })
    const since = async (query: object) => made.ask({ token: 'token-1', op: 'since', since: query })
    return { ...made, since }
  }

  const names = (answer: unknown) => (answer as { result: { events: CoreEvent[] } }).result.events.map(({ id }) => id)

  it('liest nach dem Cursor, ohne ein Ereignis einer abgeschalteten Erweiterung', async () => {
    const { since } = await connected()
    const answer = await since({ cursor: 'b1:1' })
    expect(names(answer)).toEqual(['b1:3', 'b1:4', 'b1:5'])
    expect(answer).toMatchObject({ ok: true, result: { more: false, cursor: 'b1:5' } })
  })

  it('ohne Cursor ab dem ältesten Ereignis des Journals', async () => {
    const { since } = await connected()
    expect(names(await since({}))).toEqual(['b1:1', 'b1:3', 'b1:4', 'b1:5'])
  })

  it('ein abgelaufener oder unbekannter Cursor ist expired, als Wort', async () => {
    const { since } = await connected()
    expect(await since({ cursor: 'b0:9' })).toEqual({ reason: 'expired' })
  })

  it('nur genannte Namen, mit where und Seite; der Cursor ist das letzte gelieferte Ereignis', async () => {
    const { since } = await connected()
    const filtered = await since({ names: ['ticket.created'], where: { environment: { prefix: '/projects/d' } } })
    expect(names(filtered)).toEqual(['b1:3'])
    const page = await since({ cursor: 'b1:1', limit: 1 })
    expect(page).toMatchObject({ result: { more: true, cursor: 'b1:3' } })
    expect(names(page)).toEqual(['b1:3'])
  })

  it('ohne Frage oder vor dem Anschluss ans Journal kommt ein Grund, nie ein Ereignis', async () => {
    const { since, ask } = await connected()
    expect(await ask({ token: 'token-1', op: 'since' })).toEqual({ reason: 'invalid-input' })
    expect(await since({ cursor: 'kein cursor' })).toEqual({ reason: 'invalid-input' })
    expect(await ask({ token: 'fremd', op: 'since', since: {} })).toEqual({ reason: 'not-granted' })
    const unconnected = setup()
    await unconnected.tools.start(environment, { id: 'zaehler', place: 'folder' })
    expect(await unconnected.ask({ token: 'token-1', op: 'since', since: {} })).toEqual({ reason: 'app-not-running' })
  })
})
