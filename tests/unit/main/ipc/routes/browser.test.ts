import { describe, expect, it, vi } from 'vitest'
import { browser } from '@src/shared/contract/browser'
import { createBrowserStudio } from '@src/main/browser'
import { routeBrowser } from '@src/main/ipc/routes/browser'
import { createWindowScopes } from '@src/main/page/window-scope'
import type { AppData } from '@src/main/ports/app-data'
import type { Page } from '@src/main/ports/page'
import type { AbsolutePath } from '@src/shared/brands'
import type { StoredBrowserTabs } from '@src/shared/browser'
import { fakeBrowserHost } from '@tests/fakes/browser-host'
import { fakePage, type FakePage } from '@tests/fakes/page'
import { routeHarness } from '@tests/support/route-harness'

const root = 'C:/Projekte/kunden' as AbsolutePath
const dev = { kind: 'url', origin: 'http://localhost:5173', route: '/' } as const

function memoryAppData(): AppData {
  const files = new Map<string, Record<string, unknown>>()
  return {
    read: (file) => files.get(file),
    readChecked: (file) => ({ ok: true, value: files.get(file) }),
    setKey(file, key, value) {
      const next = { ...files.get(file) }
      if (value === undefined) delete next[key]
      else next[key] = value
      files.set(file, next)
    },
    update(file, change) {
      const next = change(files.get(file))
      if (next !== undefined) files.set(file, next as Record<string, unknown>)
    }
  }
}

function setup(options: Parameters<typeof fakeBrowserHost>[0] = {}) {
  const host = fakeBrowserHost(options)
  const scopes = createWindowScopes(vi.fn())
  const studio = createBrowserStudio({
    host,
    appData: memoryAppData(),
    scopeOf: scopes.scopeOf,
    log: { error: vi.fn() }
  })
  const route = routeHarness<Page>((router) =>
    routeBrowser(router, studio, { environmentOf: (page) => (page.id === 1 ? ({ path: root } as never) : null) })
  )
  const snapshots = (page: FakePage) =>
    page.send.mock.calls.filter(([channel]) => channel === browser.snapshotChanged.channel).map(([, value]) => value)
  return { host, scopes, studio, route, snapshots }
}

describe('Browser-Tabs im Hauptprozess', () => {
  it('öffnet bis zu acht Tabs je Fenster; der neunte ergibt limit (S14)', async () => {
    const { route } = setup()
    const page = fakePage(1)
    for (let n = 0; n < 8; n++)
      expect(await route.call(browser.openTab, { tabId: `t${n}`, source: dev }, page)).toEqual({ documentEpoch: 1 })
    expect(await route.call(browser.openTab, { tabId: 't8', source: dev }, page)).toEqual({ reason: 'limit' })
    expect(await route.call(browser.openTab, { tabId: 'u0', source: dev }, fakePage(2))).toEqual({ documentEpoch: 1 })
  })

  it('gibt einen Platz nach dem Schließen wieder frei', async () => {
    const { route, host } = setup()
    const page = fakePage(1)
    for (let n = 0; n < 8; n++) await route.call(browser.openTab, { tabId: `t${n}`, source: dev }, page)
    await route.call(browser.closeTab, { tabId: 't3' }, page)
    await route.call(browser.openTab, { tabId: 'neu', source: dev }, page)
    expect(host.tabs().find((tab) => tab.tabId === 'neu')?.slot).toBe(3)
  })

  it('weist Aufrufe an Tabs eines anderen Fensters ab', async () => {
    const { route, host } = setup()
    await route.call(browser.openTab, { tabId: 't1', source: dev }, fakePage(1))
    const stranger = fakePage(2)
    expect(await route.call(browser.navigate, { tabId: 't1', action: { kind: 'reload' } }, stranger)).toEqual({
      reason: 'gone'
    })
    expect(await route.call(browser.freeze, { tabId: 't1' }, stranger)).toEqual({ reason: 'gone' })
    await route.call(browser.closeTab, { tabId: 't1' }, stranger)
    expect(host.tabs()).toHaveLength(1)
  })

  it('lädt, geht zurück und vor, lädt neu und stoppt; der Stand nennt den Verlauf', async () => {
    const { route, snapshots } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { canGoBack: false, canGoForward: false } })
    await route.call(browser.navigate, { tabId: 't1', action: { kind: 'load', source: { ...dev, route: '/b' } } }, page)
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { url: 'http://localhost:5173/b', canGoBack: true } })
    expect(await route.call(browser.history, { tabId: 't1', direction: 'back' }, page)).toEqual({ documentEpoch: 3 })
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { canGoBack: false, canGoForward: true } })
    expect(await route.call(browser.history, { tabId: 't1', direction: 'back' }, page)).toEqual({ reason: 'failed' })
    await route.call(browser.history, { tabId: 't1', direction: 'forward' }, page)
    expect(await route.call(browser.navigate, { tabId: 't1', action: { kind: 'reload' } }, page)).toEqual({
      documentEpoch: 5
    })
    await route.call(browser.navigate, { tabId: 't1', action: { kind: 'stop' } }, page)
    const seqs = snapshots(page).map((value) => (value as { seq: number }).seq)
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b))
  })

  it('nimmt den Verlauf aus dem Gast: Nach einem Link in der Seite geht Zurück (design-studio/10)', async () => {
    const { route, host, snapshots } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    host.follow('t1', { ...dev, route: '/kunden' })
    expect(snapshots(page).at(-1)).toMatchObject({
      guest: { documentEpoch: 2, url: 'http://localhost:5173/kunden', canGoBack: true, canGoForward: false }
    })
    expect(await route.call(browser.history, { tabId: 't1', direction: 'back' }, page)).toEqual({ documentEpoch: 3 })
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { url: 'http://localhost:5173/', canGoForward: true } })
  })

  it('gibt abgewiesene Adressen und einen nicht erreichbaren Dev-Server als Grund zurück', async () => {
    const { route, host } = setup()
    const page = fakePage(1)
    host.reject((address) => address.kind === 'url' && address.origin === 'https://example.com', 'blocked-origin')
    host.reject((address) => address.kind === 'url' && address.origin === 'http://localhost:9999', 'failed')
    expect(
      await route.call(
        browser.openTab,
        { tabId: 'a', source: { kind: 'url', origin: 'https://example.com', route: '/' } },
        page
      )
    ).toEqual({ reason: 'blocked-origin' })
    expect(
      await route.call(
        browser.openTab,
        { tabId: 'b', source: { kind: 'url', origin: 'http://localhost:9999', route: '/' } },
        page
      )
    ).toEqual({ reason: 'failed' })
  })

  it('meldet Absturz, Esc und Schließen des Gastes nur dem eigenen Fenster', async () => {
    const { route, host, snapshots } = setup()
    const page = fakePage(1)
    const other = fakePage(2)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    host.crash('t1')
    host.escape('t1')
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { crashed: true } })
    expect(page.send).toHaveBeenCalledWith(browser.escape.channel, { tabId: 't1' })
    expect(other.send).not.toHaveBeenCalled()
  })

  it('meldet den Absturz, auch wenn CDP danach nicht mehr antwortet; Neuladen und Schließen gehen weiter', async () => {
    const { route, host, snapshots } = setup({ hangsAfterCrash: true })
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    route.send(browser.reportBounds, { tabId: 't1', generation: 1, rect: { x: 0, y: 0, width: 10, height: 10 } }, page)
    host.crash('t1')
    let answered = false
    void route.call(browser.freeze, { tabId: 't1' }, page).then(() => {
      answered = true
    })
    await new Promise((done) => setTimeout(done, 5))
    expect(answered).toBe(false)
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { crashed: true } })
    expect(await route.call(browser.navigate, { tabId: 't1', action: { kind: 'reload' } }, page)).toEqual({
      documentEpoch: 2
    })
    expect(snapshots(page).at(-1)).toMatchObject({ guest: { crashed: false, documentEpoch: 2 } })
    await route.call(browser.closeTab, { tabId: 't1' }, page)
    expect(host.tabs()).toEqual([])
  })

  it('friert ein, verbirgt und taut auf in dieser Reihenfolge; die Aufnahme ist JPEG', async () => {
    const { route, host } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    route.send(
      browser.reportBounds,
      { tabId: 't1', generation: 1, rect: { x: 0, y: 80, width: 600, height: 500 } },
      page
    )
    const frozen = await route.call(browser.freeze, { tabId: 't1' }, page)
    expect(frozen).toMatchObject({ frozenId: 'f1', documentEpoch: 1 })
    route.send(browser.hide, { tabId: 't1', frozenId: 'f1' }, page)
    route.send(browser.thaw, { tabId: 't1' }, page)
    expect(host.calls.filter((call) => !call.startsWith('open'))).toEqual(['freeze t1', 'hide t1 f1', 'thaw t1'])
  })

  it('markiert über Hit-Test, Elementliste und Anker mit der Generation des Bildes; ein neues Dokument ist veraltet (design-studio/13)', async () => {
    const { route, host } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    const rect = { x: 0, y: 80, width: 864, height: 540 }
    route.send(browser.reportBounds, { tabId: 't1', generation: 1, rect, layout: { width: 1440, height: 900 } }, page)
    const frozen = await route.call(browser.freeze, { tabId: 't1' }, page)
    expect(frozen).toMatchObject({ documentEpoch: 1, viewport: { width: 1440, height: 900 } })
    const seen = { tabId: 't1', documentEpoch: 1 }
    expect(await route.call(browser.hover, { ...seen, point: { x: 10, y: 50 } }, page)).toEqual({
      backendNodeId: 2,
      box: { x: 0, y: 40, width: 200, height: 30 }
    })
    expect(await route.call(browser.pick, { ...seen, point: { x: 10, y: 10 } }, page)).toMatchObject({
      backendNodeId: 1,
      documentEpoch: 1,
      anchor: { role: 'button', name: 'Kunde anlegen', testId: 'create', viewport: { width: 1440, height: 900 } }
    })
    expect(await route.call(browser.candidates, seen, page)).toHaveLength(2)
    expect(await route.call(browser.pickNode, { ...seen, backendNodeId: 2 }, page)).toMatchObject({
      anchor: { role: 'searchbox' }
    })
    expect(await route.call(browser.pick, { ...seen, point: { x: 1, y: 1 } }, fakePage(2))).toEqual({ reason: 'gone' })
    route.send(browser.thaw, { tabId: 't1' }, page)
    await route.call(browser.navigate, { tabId: 't1', action: { kind: 'reload' } }, page)
    expect(await route.call(browser.pick, { ...seen, point: { x: 10, y: 10 } }, page)).toEqual({
      reason: 'stale-document'
    })
    expect(host.calls).toContain('hit t1 10,10')
  })

  it('gibt die Layoutgröße eines Viewports mit dem Rechteck an den Host (design-studio/12)', async () => {
    const { route, host } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    const rect = { x: 0, y: 80, width: 864, height: 540 }
    route.send(browser.reportBounds, { tabId: 't1', generation: 1, rect, layout: { width: 1440, height: 900 } }, page)
    expect(host.placements('t1')).toEqual([{ generation: 1, rect, layout: { width: 1440, height: 900 } }])
  })

  it('schließt die Gäste, wenn der Fensterbereich endet', async () => {
    const { route, host, scopes } = setup()
    const page = fakePage(1)
    await route.call(browser.openTab, { tabId: 't1', source: dev }, page)
    scopes.endScopeOf(page)
    await Promise.resolve()
    expect(host.calls).toContain('close-scope 1')
    expect(host.tabs()).toEqual([])
  })

  it('merkt die Tabs je Umgebung und gibt sie zurück; ein Fenster ohne Umgebung bekommt keine', async () => {
    const { route } = setup()
    const stored: StoredBrowserTabs = {
      tabs: [{ source: dev, prototypeId: 'pr-1', viewport: { preset: 'mobile' } }],
      active: 0,
      draft: { tab: 0, text: 'Knopf größer' }
    }
    route.send(browser.save, stored, fakePage(1))
    expect(await route.call(browser.restore, undefined, fakePage(1))).toEqual(stored)
    expect(await route.call(browser.restore, undefined, fakePage(2))).toEqual({ tabs: [], active: 0, draft: null })
  })
})
