/**
 * Die Liste der Nutzer-Erweiterungen für das Fenster (erweiterungen/10): Nutzerdaten und der Ordner des Fensters.
 * Dazu der Erweiterungs-Host (erweiterungen/12): abgeschaltete mit Grund, Aufrufe `ext.<id>.*`, abgesicherter Start.
 */
import { expect, it, vi } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { userExtensions } from '@src/shared/contract/user-extensions'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeUserExtensions, type HostRoutes } from '@src/main/ipc/routes/user-extensions'
import type { PageReload } from '@src/main/windows'
import { routeHarness } from '@tests/support/route-harness'
import { fakePage } from '@tests/fakes/connection'

const root = absolutePath('/projekte/minimap')
const inFolder = fakePage(1)
const onStartPage = fakePage(2)

/** Die Aufsicht über den Host als Ersatz: nichts abgeschaltet, kein Aufruf beantwortet. */
const fakeHost = (over: Partial<HostRoutes> = {}): HostRoutes => ({
  call: vi.fn(async () => ({ reason: 'not-running' as const })),
  failures: () => new Map(),
  refresh: vi.fn(async () => {}),
  safeMode: false,
  restart: vi.fn(),
  ...over
})
/** Das Neuladen als Ersatz: Der Nutzer stimmt sofort zu (`windows/reload-pages.ts`, eigener Test). */
const fakeReload = (over: Partial<PageReload> = {}): PageReload => ({
  one: vi.fn(async () => ({ reloaded: true as const })),
  ofEnvironment: async (_root, commit) => commit(),
  leaving: () => false,
  ...over
})
const noPages = { environmentPages: () => [] }
const keyOf = (id: string, environment?: AbsolutePath) => (environment ? `${id}.f1` : id)

it('liest mit dem Ordner des Fensters; auf der Startseite nur die Nutzerdaten', async () => {
  const list = vi.fn(async (environment?: AbsolutePath) => [
    { id: 'zaehler', place: 'user' as const, state: { kind: 'ready' as const } },
    ...(environment ? [{ id: 'team', place: 'folder' as const, state: { kind: 'untrusted' as const } }] : [])
  ])
  const registry = {
    ...noPages,
    environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : null)
  }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(
      router,
      { list, trust: vi.fn(), revokeTrust: vi.fn(), keyOf },
      registry,
      fakeHost(),
      fakeReload()
    )
  )
  expect((await harness.call(userExtensions.list, undefined, inFolder)).map(({ id }) => id)).toEqual([
    'zaehler',
    'team'
  ])
  expect(list).toHaveBeenLastCalledWith(root)
  expect((await harness.call(userExtensions.list, undefined, onStartPage)).map(({ id }) => id)).toEqual(['zaehler'])
  expect(list).toHaveBeenLastCalledWith(undefined)
})

it('Vertrauen und Zurücknehmen gelten dem Ordner des Fensters; auf der Startseite gibt es keinen (erweiterungen/11)', async () => {
  const trust = vi.fn(() => ({ saved: true as const }))
  const revokeTrust = vi.fn(() => ({ saved: true as const }))
  const registry = {
    ...noPages,
    environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : null)
  }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(router, { list: async () => [], trust, revokeTrust, keyOf }, registry, fakeHost(), fakeReload())
  )
  const hashes = { team: 'a'.repeat(64) }
  expect(await harness.call(userExtensions.trust, { hashes }, inFolder)).toEqual({ saved: true })
  expect(trust).toHaveBeenCalledWith(root, hashes)
  expect(await harness.call(userExtensions.revokeTrust, undefined, inFolder)).toEqual({ saved: true })
  expect(revokeTrust).toHaveBeenCalledWith(root)
  expect(await harness.call(userExtensions.trust, { hashes }, onStartPage)).toEqual({ reason: 'no-folder' })
  expect(await harness.call(userExtensions.revokeTrust, undefined, onStartPage)).toEqual({ reason: 'no-folder' })
  expect(trust).toHaveBeenCalledTimes(1)
})

it('was die Aufsicht abschaltete, steht als fehlgeschlagen mit Grund; nach dem Lesen gleicht sie ab (erweiterungen/12)', async () => {
  const list = async () => [
    { id: 'kaputt', place: 'user' as const, state: { kind: 'ready' as const } },
    { id: 'heil', place: 'user' as const, state: { kind: 'ready' as const } }
  ]
  const host = fakeHost({ failures: () => new Map([['kaputt', 'crashed' as const]]) })
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(
      router,
      { list, trust: vi.fn(), revokeTrust: vi.fn(), keyOf },
      { ...noPages, environmentOf: () => null },
      host,
      fakeReload()
    )
  )
  expect((await harness.call(userExtensions.list, undefined, inFolder)).map(({ state }) => state)).toEqual([
    { kind: 'failed', reason: 'crashed' },
    { kind: 'ready' }
  ])
  expect(host.refresh).toHaveBeenCalled()
})

it('ein Aufruf ext.<id>.<name> geht an die Instanz für den Ordner des Fensters (erweiterungen/12, Q20)', async () => {
  const host = fakeHost({ call: vi.fn(async () => ({ output: 3 })) })
  const registry = {
    ...noPages,
    environmentOf: (page: Page) => (page === inFolder ? { path: root, name: 'minimap' } : null)
  }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(
      router,
      { list: async () => [], trust: vi.fn(), revokeTrust: vi.fn(), keyOf },
      registry,
      host,
      fakeReload()
    )
  )
  const call = { channel: 'ext.team.zaehlen', input: { von: 2 } }
  expect(await harness.call(userExtensions.call, call, inFolder)).toEqual({ output: 3 })
  expect(host.call).toHaveBeenLastCalledWith('team.f1', 'zaehlen', { von: 2 })
  await harness.call(userExtensions.call, call, onStartPage)
  expect(host.call).toHaveBeenLastCalledWith('team', 'zaehlen', { von: 2 })
})

it('abgesicherter Start: das Fenster fragt ihn ab und startet neu, mit oder ohne (erweiterungen/12, Q23)', async () => {
  const host = fakeHost({ safeMode: true })
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(
      router,
      { list: async () => [], trust: vi.fn(), revokeTrust: vi.fn(), keyOf },
      { ...noPages, environmentOf: () => null },
      host,
      fakeReload()
    )
  )
  expect(await harness.call(userExtensions.mode, undefined, inFolder)).toEqual({ safeMode: true, announce: true })
  // Der Hinweis kommt einmal je Lauf, auch mit mehreren Fenstern.
  expect(await harness.call(userExtensions.mode, undefined, onStartPage)).toEqual({ safeMode: true, announce: false })
  await harness.call(userExtensions.restart, { safeMode: false }, inFolder)
  expect(host.restart).toHaveBeenCalledWith(false)
})

it('Zurücknehmen läuft über das Neuladen aller Fenster des Ordners; danach enden die Haupt-Teile (erweiterungen/96)', async () => {
  const order: string[] = []
  const revokeTrust = vi.fn(() => (order.push('gespeichert'), { saved: true as const }))
  const host = fakeHost({ refresh: vi.fn(async () => void order.push('Haupt-Teile abgeglichen')) })
  const ofEnvironment: PageReload['ofEnvironment'] = async (asked, commit) => {
    order.push(`gefragt: ${asked}`)
    const result = commit()
    order.push('neu geladen')
    return result
  }
  const registry = { ...noPages, environmentOf: () => ({ path: root, name: 'minimap' }) }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(
      router,
      { list: async () => [], trust: vi.fn(), revokeTrust, keyOf },
      registry,
      host,
      fakeReload({ ofEnvironment })
    )
  )
  expect(await harness.call(userExtensions.revokeTrust, undefined, inFolder)).toEqual({ saved: true })
  expect(order).toEqual([`gefragt: ${root}`, 'gespeichert', 'Haupt-Teile abgeglichen', 'neu geladen'])
})

it('bricht der Nutzer ab, bleibt das Vertrauen; „Fenster neu laden“ gilt nur dem fragenden Fenster (erweiterungen/96)', async () => {
  const revokeTrust = vi.fn()
  const host = fakeHost()
  const canceled = async () => ({ reason: 'canceled' as const })
  const reload = fakeReload({ ofEnvironment: canceled, one: vi.fn(canceled) })
  const registry = { ...noPages, environmentOf: () => ({ path: root, name: 'minimap' }) }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(router, { list: async () => [], trust: vi.fn(), revokeTrust, keyOf }, registry, host, reload)
  )
  expect(await harness.call(userExtensions.revokeTrust, undefined, inFolder)).toEqual({ reason: 'canceled' })
  expect(revokeTrust).not.toHaveBeenCalled()
  expect(host.refresh).not.toHaveBeenCalled()
  expect(await harness.call(userExtensions.reloadWindow, undefined, inFolder)).toEqual({ reason: 'canceled' })
  expect(reload.one).toHaveBeenCalledExactlyOnceWith(inFolder)
})

it('nach dem Entzug fragt jedes neu geladene Fenster des Ordners einmal nicht; andere und das nächste Öffnen schon (E297)', async () => {
  const other = absolutePath('/projekte/anderes')
  const [beside, elsewhere] = [fakePage(3), fakePage(4)]
  const folderOf = new Map([
    [inFolder, root],
    [beside, root],
    [elsewhere, other]
  ])
  const opened = [...folderOf].map(([page, path]) => ({ page, environment: { path, name: 'x' } }))
  const registry = {
    environmentPages: () => opened,
    environmentOf: (page: Page) => opened.find((one) => one.page === page)?.environment ?? null
  }
  let saved: ReturnType<Parameters<typeof routeUserExtensions>[1]['revokeTrust']> = { reason: 'failed' }
  const extensions = { list: async () => [], trust: vi.fn(), revokeTrust: () => saved, keyOf }
  const harness = routeHarness<Page>((router) =>
    routeUserExtensions(router, extensions, registry, fakeHost(), fakeReload())
  )
  const quiet = (page: Page) => harness.call(userExtensions.justRevoked, undefined, page)

  await harness.call(userExtensions.revokeTrust, undefined, inFolder)
  expect(await quiet(inFolder)).toBe(false)

  saved = { saved: true }
  await harness.call(userExtensions.revokeTrust, undefined, inFolder)
  expect(await quiet(elsewhere)).toBe(false)
  expect([await quiet(inFolder), await quiet(beside)]).toEqual([true, true])
  expect([await quiet(inFolder), await quiet(beside)]).toEqual([false, false])
})

it('bis die alte Seite weg ist, nimmt der Ordner kein Vertrauen an, und sie verbraucht die Auskunft nicht (M2-62)', async () => {
  let unloading = false
  const reload = fakeReload({ leaving: (folder) => unloading && folder === root })
  const trust = vi.fn(() => ({ saved: true as const }))
  const registry = {
    environmentPages: () => [{ page: inFolder, environment: { path: root, name: 'x' } }],
    environmentOf: () => ({ path: root, name: 'x' })
  }
  const extensions = { list: async () => [], trust, revokeTrust: () => ({ saved: true as const }), keyOf }
  const harness = routeHarness<Page>((router) => routeUserExtensions(router, extensions, registry, fakeHost(), reload))
  const hashes = { team: 'a'.repeat(64) }

  await harness.call(userExtensions.revokeTrust, undefined, inFolder)
  unloading = true
  expect(await harness.call(userExtensions.trust, { hashes }, inFolder)).toEqual({ reason: 'failed' })
  expect(await harness.call(userExtensions.justRevoked, undefined, inFolder)).toBe(false)
  expect(trust).not.toHaveBeenCalled()

  unloading = false
  expect(await harness.call(userExtensions.justRevoked, undefined, inFolder)).toBe(true)
  expect(await harness.call(userExtensions.trust, { hashes }, inFolder)).toEqual({ saved: true })
})
