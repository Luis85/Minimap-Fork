import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { anyGuest, denyWindowOpen, guardEveryPage, mayNavigate, type GuardedPage } from '@src/main/page/page-guards'
import { asContents, createFakeWebContents } from '@tests/unit/fake-window'

describe('Fenster bleiben bei der App', () => {
  it('lässt die Seite sich selbst neu laden, aber nirgends sonst hin', () => {
    const page = 'file:///C:/Programme/Minimap/resources/app.asar/out/renderer/index.html'
    expect(mayNavigate(page, page)).toBe(true)
    // Eine abgelegte Datei, ein Link aus der Vorschau, eine andere Seite der App.
    expect(mayNavigate('file:///C:/Users/x/Bild.png', page)).toBe(false)
    expect(mayNavigate('https://example.com/', page)).toBe(false)
    expect(mayNavigate(`${page}?anders`, page)).toBe(false)
    expect(mayNavigate(`${page}#teil`, page)).toBe(false)
    expect(mayNavigate('http://localhost:5173/', 'http://localhost:5173/')).toBe(true)
  })

  it('öffnet nie ein neues Fenster der App', () => {
    expect(denyWindowOpen()).toEqual({ action: 'deny' })
  })
})

/** Die Hülle der App, nachgebaut: Sie meldet `web-contents-created` wie Electron. */
function fakeApp() {
  const emitter = new EventEmitter()
  return {
    emitter,
    on(event: 'web-contents-created', listener: (event: unknown, page: GuardedPage) => void) {
      emitter.on(event, listener)
      return { dispose: () => void emitter.removeListener(event, listener) }
    }
  }
}

describe('Schutz für jede Seite an einer Stelle (security/07)', () => {
  it('schützt eine Seite, die nicht über `createWindows` entstand', () => {
    const app = fakeApp()
    guardEveryPage(app)
    // Etwa eine Seite, die ein Fehler oder ein Angriff an `createWindows` vorbei öffnet.
    const page = createFakeWebContents({ url: 'app://minimap/index.html' })
    app.emitter.emit('web-contents-created', {}, asContents(page))

    const away = { url: 'https://fremd.example/', preventDefault: vi.fn() }
    page.emit('will-navigate', away)
    expect(away.preventDefault).toHaveBeenCalledOnce()
    const reload = { url: 'app://minimap/index.html', preventDefault: vi.fn() }
    page.emit('will-navigate', reload)
    expect(reload.preventDefault).not.toHaveBeenCalled()

    const open = page.setWindowOpenHandler.mock.calls[0]![0] as (details: { url: string }) => unknown
    expect(open({ url: 'https://example.com/' })).toEqual({ action: 'deny' })
    expect(open({ url: 'file:///etc/passwd' })).toEqual({ action: 'deny' })

    const webview = { preventDefault: vi.fn() }
    page.emit('will-attach-webview', webview)
    expect(webview.preventDefault).toHaveBeenCalledOnce()
  })

  it('lässt einen Gast des Studios navigieren, sobald der Host ihn kennt; Pop-ups und webview bleiben verboten (S9)', () => {
    const app = fakeApp()
    const guests = new Set<number>()
    guardEveryPage(app, (page) => guests.has(page.pageId))
    const page = createFakeWebContents({ url: 'http://localhost:5173/' })
    // `web-contents-created` kommt im Konstruktor der View, bevor der Host den Gast kennt.
    app.emitter.emit('web-contents-created', {}, asContents(page))
    guests.add(page.id)

    const link = { url: 'http://localhost:5173/kunden', preventDefault: vi.fn() }
    page.emit('will-navigate', link)
    expect(link.preventDefault).not.toHaveBeenCalled()
    const open = page.setWindowOpenHandler.mock.calls[0]![0] as (details: { url: string }) => unknown
    expect(open({ url: 'http://localhost:5173/neu' })).toEqual({ action: 'deny' })
    const webview = { preventDefault: vi.fn() }
    page.emit('will-attach-webview', webview)
    expect(webview.preventDefault).toHaveBeenCalledOnce()
  })

  it('kein `beforeunload` hält das Fenster auf, auch nicht das einer Erweiterung; einen Gast hält sein Host (erweiterungen/96)', () => {
    const app = fakeApp()
    const guest = createFakeWebContents({ url: 'http://localhost:5173/' })
    guardEveryPage(app, (page) => page.pageId === guest.id)
    const page = createFakeWebContents({ url: 'app://minimap/index.html' })
    for (const one of [page, guest]) app.emitter.emit('web-contents-created', {}, asContents(one))
    const [held, guestHeld] = [{ preventDefault: vi.fn() }, { preventDefault: vi.fn() }]
    page.emit('will-prevent-unload', held)
    guest.emit('will-prevent-unload', guestHeld)
    expect(held.preventDefault).toHaveBeenCalledOnce()
    expect(guestHeld.preventDefault).not.toHaveBeenCalled()
  })

  it('hört nach dem Abbau auf neue Seiten nicht mehr', () => {
    const app = fakeApp()
    guardEveryPage(app).dispose()
    const page = createFakeWebContents()
    app.emitter.emit('web-contents-created', {}, asContents(page))
    expect(page.setWindowOpenHandler).not.toHaveBeenCalled()
  })
})

describe('Gäste mehrerer Hosts', () => {
  it('ist ein Gast, sobald einer der Hosts die Seite kennt (Studio oder Interaktionsseiten)', () => {
    const studio = { isGuest: (page: { pageId: string }) => page.pageId === 'studio' }
    const interactions = { isGuest: (page: { pageId: string }) => page.pageId === 'frage' }
    const isGuest = anyGuest(studio, interactions)
    expect(['studio', 'frage', 'fenster'].map((pageId) => isGuest({ pageId }))).toEqual([true, true, false])
  })
})
