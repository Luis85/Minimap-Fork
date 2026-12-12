import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BrowserHostEvent } from '@src/shared/browser'

/** WebContents eines Gastes, nachgebaut: Ereignisse wie Electron, Aufrufe als `vi.fn()`. */
class FakeContents extends EventEmitter {
  static next = 100
  readonly id = FakeContents.next++
  destroyed = false
  url = ''
  readonly order: string[] = []
  readonly debugger = Object.assign(new EventEmitter(), {
    attached: false,
    attach: vi.fn((_version: string) => {
      if (this.debugger.attached) throw new Error('Debugger is already attached to the target')
      this.debugger.attached = true
      this.order.push('attach')
    }),
    detach: vi.fn(() => {
      this.debugger.attached = false
      this.order.push('detach')
    }),
    isAttached: () => this.debugger.attached,
    sendCommand: vi.fn(async (_method: string, _params?: object): Promise<object> => ({}))
  })
  readonly navigationHistory = {
    back: false,
    forward: false,
    canGoBack: () => this.navigationHistory.back,
    canGoForward: () => this.navigationHistory.forward,
    goBack: vi.fn(),
    goForward: vi.fn()
  }
  readonly loadURL = vi.fn(async (url: string) => {
    this.order.push(`load ${url}`)
  })
  readonly reload = vi.fn()
  readonly stop = vi.fn()
  readonly capturePage = vi.fn(async () => ({
    getSize: () => ({ width: 2000, height: 1400 }),
    toJPEG: (quality: number) => Buffer.from([0xff, 0xd8, quality])
  }))
  readonly close = vi.fn((..._args: unknown[]) => {
    this.order.push('close')
    this.destroyed = true
    this.emit('destroyed')
  })
  getTitle = () => 'Kunden'
  getURL = () => this.url
  isDestroyed = () => this.destroyed
  /** Ein neues Dokument im Hauptrahmen. */
  navigateTo(url: string): void {
    this.url = url
    this.emit('did-navigate', {}, url)
  }
}

class FakeView {
  readonly webContents = new FakeContents()
  readonly setBounds = vi.fn()
  readonly setVisible = vi.fn()
  readonly options: { webPreferences: Record<string, unknown> }
  constructor(options: { webPreferences: Record<string, unknown> }) {
    this.options = options
    electron.views.push(this)
  }
}

const electron = vi.hoisted(() => ({
  views: [] as FakeView[],
  sessions: new Map<string, { clearStorageData: ReturnType<typeof vi.fn>; name: string }>()
}))
vi.mock('electron', () => ({
  WebContentsView: class {
    constructor(options: { webPreferences: Record<string, unknown> }) {
      return new FakeView(options)
    }
  },
  session: {
    fromPartition(name: string) {
      let found = electron.sessions.get(name)
      if (!found) {
        found = { name, clearStorageData: vi.fn(async () => undefined) }
        electron.sessions.set(name, found)
      }
      return found
    }
  },
  BrowserWindow: { getAllWindows: () => [] }
}))

const { electronBrowserHost } = await import('@src/main/adapters/electron/browser-host')

const owner = { id: 1 }
const dev = { kind: 'url', origin: 'http://localhost:5173', route: '/' } as const

function setup() {
  const order: string[] = []
  const window = {
    contentView: {
      addChildView: vi.fn(() => order.push('add')),
      removeChildView: vi.fn(() => order.push('remove'))
    },
    webContents: { getZoomFactor: vi.fn(() => 1.25), focus: vi.fn() }
  }
  let windowOpen = true
  const policy = {
    partitionOf: (_owner: unknown, address: typeof dev) => `studio:1:${address.origin}`,
    urlOf: (_owner: unknown, address: typeof dev | { kind: 'file'; path: string }) =>
      address.kind === 'file' ? { reason: 'capability-unavailable' as const } : `${address.origin}${address.route}`,
    prepareSession: vi.fn(),
    prepareGuest: vi.fn()
  }
  const host = electronBrowserHost({
    log: { error: vi.fn() },
    policy: policy as never,
    windowOf: () => (windowOpen ? (window as never) : undefined)
  })
  const events: BrowserHostEvent[] = []
  host.on((event) => events.push(event))
  const view = (index = -1) => electron.views.at(index)!
  /** Öffnet einen Tab und lässt seinen Gast das erste Dokument zeigen. */
  async function open(tabId = 't1', address: typeof dev = dev) {
    const opened = host.open(owner, { tabId, slot: 0, address })
    await vi.waitFor(() => expect(view().webContents.loadURL).toHaveBeenCalled())
    view().webContents.navigateTo(`${address.origin}${address.route}`)
    return opened
  }
  const closeWindow = () => (windowOpen = false)
  return { host, window, policy, events, view, open, order, closeWindow }
}

const shown = (generation: number) => ({ generation, rect: { x: 10.2, y: 20, width: 100, height: 50.5 } })

beforeEach(() => {
  electron.views.length = 0
  electron.sessions.clear()
})
afterEach(() => void vi.useRealTimers())

describe('View-Adapter: Öffnen und Partition (S9, S16)', () => {
  it('öffnet einen Gast ohne Preload in der Sandbox und hängt den Debugger vor dem ersten Laden an', async () => {
    const { open, view, policy, events } = setup()
    expect(await open()).toEqual({ tabId: 't1', documentEpoch: 1 })
    const { webPreferences } = view().options
    expect(webPreferences).toMatchObject({ sandbox: true, contextIsolation: true, nodeIntegration: false })
    expect(webPreferences).not.toHaveProperty('preload')
    expect(webPreferences['session']).toBe(electron.sessions.get('studio:1:http://localhost:5173'))
    expect(view().webContents.order).toEqual(['attach', 'load http://localhost:5173/'])
    expect(policy.prepareSession).toHaveBeenCalledOnce()
    expect(policy.prepareGuest).toHaveBeenCalledWith(view().webContents)
    expect(events).toContainEqual({
      kind: 'document',
      document: { tabId: 't1', documentEpoch: 1 },
      url: 'http://localhost:5173/',
      title: 'Kunden',
      canGoBack: false,
      canGoForward: false
    })
  })

  it('teilt die Partition einer Quelle zwischen Tabs und leert sie mit dem letzten Tab', async () => {
    const { host, open, policy } = setup()
    await open('t1')
    await open('t2')
    const partition = electron.sessions.get('studio:1:http://localhost:5173')!
    expect(policy.prepareSession).toHaveBeenCalledOnce()
    await host.close('t1')
    expect(partition.clearStorageData).not.toHaveBeenCalled()
    await host.close('t2')
    expect(partition.clearStorageData).toHaveBeenCalledOnce()
  })

  it('weist ab: gleiche Kennung, neunter Tab, Projekt-HTML ohne Gastprotokoll, Fenster weg', async () => {
    const { host, open, closeWindow } = setup()
    for (let index = 0; index < 8; index++) await open(`t${index}`)
    expect(await host.open(owner, { tabId: 't0', slot: 0, address: dev })).toEqual({ reason: 'failed' })
    expect(await host.open(owner, { tabId: 't8', slot: 8, address: dev })).toEqual({ reason: 'limit' })
    const other = { id: 2 }
    expect(await host.open(other, { tabId: 'f', slot: 0, address: { kind: 'file', path: 'a.html' } })).toEqual({
      reason: 'capability-unavailable'
    })
    closeWindow()
    expect(await host.open(other, { tabId: 'u', slot: 0, address: dev })).toEqual({ reason: 'gone' })
  })

  it('kennt seine Gäste für die Wächter, auch erst nach dem Konstruktor', async () => {
    const { host, open, view } = setup()
    await open()
    expect(host.isGuest({ id: view().webContents.id })).toBe(true)
    expect(host.isGuest({ id: 1 })).toBe(false)
    await host.close('t1')
    expect(host.isGuest({ id: view().webContents.id })).toBe(false)
  })
})

describe('View-Adapter: Navigation und Dokumentgeneration', () => {
  it('erhöht die Generation je Dokument und meldet den Verlauf des Gastes', async () => {
    const { host, open, view, events } = setup()
    await open()
    const contents = view().webContents
    // Ein Link in der Seite: ein Dokument ohne Aufruf von außen.
    contents.navigationHistory.back = true
    contents.navigateTo('http://localhost:5173/kunden')
    expect(events.at(-1)).toMatchObject({ document: { documentEpoch: 2 }, canGoBack: true })
    const back = host.navigate('t1', { kind: 'back' })
    expect(contents.navigationHistory.goBack).toHaveBeenCalledOnce()
    contents.navigationHistory.back = false
    contents.navigationHistory.forward = true
    contents.navigateTo('http://localhost:5173/')
    expect(await back).toEqual({ tabId: 't1', documentEpoch: 3 })
    expect(await host.navigate('t1', { kind: 'back' })).toEqual({ reason: 'failed' })
    // Sprung in der Seite: dasselbe Dokument.
    const hash = host.navigate('t1', { kind: 'load', address: { ...dev, route: '/#unten' } })
    await vi.waitFor(() => expect(contents.loadURL).toHaveBeenCalledTimes(2))
    contents.emit('did-navigate-in-page', {}, 'http://localhost:5173/#unten', true)
    expect(await hash).toEqual({ tabId: 't1', documentEpoch: 3 })
    const reload = host.navigate('t1', { kind: 'reload' })
    contents.navigateTo('http://localhost:5173/#unten')
    expect(await reload).toEqual({ tabId: 't1', documentEpoch: 4 })
    contents.emit('did-start-loading')
    expect(await host.navigate('t1', { kind: 'stop' })).toEqual({ tabId: 't1', documentEpoch: 4 })
    expect(contents.stop).toHaveBeenCalledOnce()
    contents.emit('did-stop-loading')
    expect(events.filter((event) => event.kind === 'loading')).toEqual([
      { kind: 'loading', tabId: 't1', loading: true },
      { kind: 'loading', tabId: 't1', loading: false }
    ])
  })

  it('gibt failed für einen nicht erreichbaren Dev-Server, übergeht Abbrüche und endet ohne Dokument mit dem alten', async () => {
    const { host, open, view } = setup()
    await open()
    const contents = view().webContents
    const refused = host.navigate('t1', { kind: 'reload' })
    contents.emit('did-fail-load', {}, -3, 'ERR_ABORTED', 'x', true)
    contents.emit('did-fail-load', {}, -102, 'ERR_CONNECTION_REFUSED', 'x', false)
    contents.emit('did-fail-load', {}, -102, 'ERR_CONNECTION_REFUSED', 'x', true)
    expect(await refused).toEqual({ reason: 'failed' })
    const stopped = host.navigate('t1', { kind: 'reload' })
    contents.emit('did-stop-loading')
    expect(await stopped).toEqual({ tabId: 't1', documentEpoch: 1 })
  })

  it('gibt timeout, wenn eine Navigation 30 s kein Dokument bringt', async () => {
    const { host, open } = setup()
    await open()
    vi.useFakeTimers()
    const waiting = host.navigate('t1', { kind: 'reload' })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(await waiting).toEqual({ reason: 'timeout' })
  })

  it('ersetzt den Gast bei einer anderen Quelle: neue Partition, gleiche Lage, Generation läuft weiter', async () => {
    const { host, open, view, window } = setup()
    await open()
    host.place('t1', shown(1))
    const first = view()
    const loaded = host.navigate('t1', {
      kind: 'load',
      address: { kind: 'url', origin: 'http://127.0.0.1:4000', route: '/' }
    })
    await vi.waitFor(() => expect(electron.views).toHaveLength(2))
    await vi.waitFor(() => expect(view().webContents.loadURL).toHaveBeenCalled())
    expect(first.webContents.close).toHaveBeenCalledOnce()
    expect(electron.sessions.get('studio:1:http://localhost:5173')!.clearStorageData).toHaveBeenCalledOnce()
    expect(view().options.webPreferences['session']).toBe(electron.sessions.get('studio:1:http://127.0.0.1:4000'))
    expect(window.contentView.addChildView).toHaveBeenLastCalledWith(view())
    view().webContents.navigateTo('http://127.0.0.1:4000/')
    expect(await loaded).toEqual({ tabId: 't1', documentEpoch: 2 })
  })
})

describe('View-Adapter: Lage, Tabwechsel und Einfrieren', () => {
  it('setzt Rechteck × Zoom der App-Seite nach außen gerundet und verwirft ältere Generationen', async () => {
    const { host, open, view, window } = setup()
    await open()
    host.place('t1', shown(2))
    expect(view().setBounds).toHaveBeenLastCalledWith({ x: 12, y: 25, width: 126, height: 64 })
    expect(window.contentView.addChildView).toHaveBeenCalledOnce()
    host.place('t1', { generation: 1, shown: false })
    expect(window.contentView.removeChildView).not.toHaveBeenCalled()
    host.place('t1', { generation: 3, shown: false })
    expect(window.contentView.removeChildView).toHaveBeenCalledWith(view())
  })

  it('fragt einen abgenommenen (inaktiven) Tab nicht über CDP', async () => {
    const { host, open, view } = setup()
    const document = await open()
    if ('reason' in document) throw new Error('offen')
    expect(await host.hitTest(document, { x: 1, y: 1 })).toEqual({ reason: 'hidden' })
    expect(await host.freeze('t1')).toEqual({ reason: 'hidden' })
    expect(view().webContents.debugger.sendCommand).not.toHaveBeenCalled()
    expect(view().webContents.capturePage).not.toHaveBeenCalled()
  })

  it('friert als JPEG ein, verbirgt nur mit der passenden Aufnahme, gibt den Fokus der App und taut auf', async () => {
    const { host, open, view, window } = setup()
    const document = await open()
    if ('reason' in document) throw new Error('offen')
    host.place('t1', shown(1))
    const frozen = await host.freeze('t1')
    expect(frozen).toEqual({
      frozenId: 'f1',
      document: { tabId: 't1', documentEpoch: 1 },
      size: { width: 2000, height: 1400 },
      jpeg: new Uint8Array([0xff, 0xd8, 85])
    })
    expect(await host.freeze('t1')).toEqual({ reason: 'busy' })
    host.hide('t1', 'anders')
    expect(view().setVisible).not.toHaveBeenCalled()
    host.hide('t1', 'f1')
    expect(view().setVisible).toHaveBeenCalledWith(false)
    expect(window.webContents.focus).toHaveBeenCalledOnce()
    // Bei verborgener View hängt `Page.captureScreenshot`: nie gerufen.
    expect(await host.capture(document, { x: 0, y: 0, width: 10, height: 10 })).toEqual({ reason: 'hidden' })
    expect(view().webContents.debugger.sendCommand).not.toHaveBeenCalled()
    // Hit-Test geht auf der eingefrorenen Aufnahme weiter.
    view().webContents.debugger.sendCommand.mockResolvedValueOnce({ backendNodeId: 3 })
    expect(await host.hitTest(document, { x: 4.6, y: 5 })).toEqual({ ...document, backendNodeId: 3 })
    expect(view().webContents.debugger.sendCommand).toHaveBeenCalledWith('DOM.getNodeForLocation', {
      x: 5,
      y: 5,
      includeUserAgentShadowDOM: false,
      ignorePointerEventsNone: true
    })
    host.thaw('t1')
    expect(view().setVisible).toHaveBeenLastCalledWith(true)
  })

  it('nimmt die Aufnahme mit Page.captureScreenshot in Gerätepixeln, solange die View sichtbar ist', async () => {
    const { host, open, view } = setup()
    const document = await open()
    if ('reason' in document) throw new Error('offen')
    host.place('t1', shown(1))
    const png = Buffer.alloc(24)
    png.writeUInt32BE(400, 16)
    png.writeUInt32BE(96, 20)
    view().webContents.debugger.sendCommand.mockResolvedValueOnce({ data: png.toString('base64') })
    expect(await host.capture(document, { x: 45, y: 65, width: 200, height: 48 })).toEqual({
      png: new Uint8Array(png),
      size: { width: 400, height: 96 }
    })
    expect(view().webContents.debugger.sendCommand).toHaveBeenCalledWith('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 45, y: 65, width: 200, height: 48, scale: 1 }
    })
  })
})

describe('View-Adapter: CDP, Absturz und Debugger', () => {
  async function placed() {
    const parts = setup()
    const document = await parts.open()
    if ('reason' in document) throw new Error('offen')
    parts.host.place('t1', shown(1))
    return { ...parts, document, contents: parts.view().webContents }
  }

  it('weist eine Referenz einer älteren Generation ab, auch nach Wechsel der Herkunft', async () => {
    const { host, document, contents } = await placed()
    contents.navigateTo('http://127.0.0.1:4000/')
    expect(await host.describe({ ...document, backendNodeId: 3 })).toEqual({ reason: 'stale-document' })
    expect(await host.hitTest(document, { x: 1, y: 1 })).toEqual({ reason: 'stale-document' })
    expect(contents.debugger.sendCommand).not.toHaveBeenCalled()
  })

  it('weist eine Antwort ab, die erst nach einem neuen Dokument kommt', async () => {
    const { host, document, contents } = await placed()
    contents.debugger.sendCommand.mockImplementationOnce(async () => {
      contents.navigateTo('http://localhost:5173/neu')
      return { backendNodeId: 3 }
    })
    expect(await host.hitTest(document, { x: 1, y: 1 })).toEqual({ reason: 'stale-document' })
  })

  it('beendet nach einem Absturz laufende und neue Aufrufe sofort mit crashed; Neuladen geht wieder', async () => {
    const { host, document, contents, events } = await placed()
    contents.debugger.sendCommand.mockImplementationOnce(() => new Promise(() => {}))
    const running = host.hitTest(document, { x: 1, y: 1 })
    contents.emit('render-process-gone', {}, { reason: 'crashed' })
    expect(await running).toEqual({ reason: 'crashed' })
    expect(events).toContainEqual({ kind: 'crashed', tabId: 't1' })
    expect(await host.hitTest({ tabId: 't1', documentEpoch: 2 }, { x: 1, y: 1 })).toEqual({ reason: 'crashed' })
    expect(await host.freeze('t1')).toEqual({ reason: 'crashed' })
    const reload = host.navigate('t1', { kind: 'reload' })
    contents.navigateTo('http://localhost:5173/')
    // Absturz und Neuladen: je ein neues Dokument.
    expect(await reload).toEqual({ tabId: 't1', documentEpoch: 3 })
    contents.debugger.sendCommand.mockResolvedValueOnce({ backendNodeId: 4 })
    expect(await host.hitTest({ tabId: 't1', documentEpoch: 3 }, { x: 1, y: 1 })).toMatchObject({ backendNodeId: 4 })
  })

  it('endet nach 2 s mit timeout, wenn CDP nicht antwortet', async () => {
    const { host, document, contents } = await placed()
    vi.useFakeTimers()
    contents.debugger.sendCommand.mockImplementationOnce(() => new Promise(() => {}))
    const waiting = host.hitTest(document, { x: 1, y: 1 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(await waiting).toEqual({ reason: 'timeout' })
  })

  it('meldet einen gelösten Debugger und antwortet dann mit capability-unavailable; Neuladen hängt ihn wieder an', async () => {
    const { host, document, contents, events } = await placed()
    contents.debugger.attached = false
    contents.debugger.emit('detach', {}, 'target closed')
    expect(events).toContainEqual({ kind: 'debugger-detached', tabId: 't1' })
    expect(await host.hitTest(document, { x: 1, y: 1 })).toEqual({ reason: 'capability-unavailable' })
    const reload = host.navigate('t1', { kind: 'reload' })
    expect(contents.debugger.attach).toHaveBeenCalledTimes(2)
    contents.navigateTo('http://localhost:5173/')
    await reload
  })

  it('ergibt capability-unavailable, wenn ein zweites Anhängen scheitert', async () => {
    const { host, contents, events } = await placed()
    contents.debugger.attached = false
    contents.debugger.emit('detach', {}, 'replaced_with_devtools')
    contents.debugger.attach.mockImplementationOnce(() => {
      throw new Error('Debugger is already attached to the target')
    })
    const reload = host.navigate('t1', { kind: 'reload' })
    contents.navigateTo('http://localhost:5173/')
    const again = await reload
    if ('reason' in again) throw new Error('neu geladen')
    expect(await host.hitTest(again, { x: 1, y: 1 })).toEqual({ reason: 'capability-unavailable' })
    expect(events.filter((event) => event.kind === 'debugger-detached')).toHaveLength(2)
    expect(contents.debugger.sendCommand).not.toHaveBeenCalled()
  })

  it('beschreibt ein Element mit Rolle, Test-ID, Vorfahren, Box und Stilen, ohne den Wert eines Feldes', async () => {
    const { host, document, contents } = await placed()
    const answers: Record<string, object> = {
      'DOM.describeNode': { node: { localName: 'input', attributes: ['data-testid', 'passwort'] } },
      'Accessibility.getPartialAXTree': {
        nodes: [
          { nodeId: '1', role: { value: 'form' }, name: { value: 'Anmelden' } },
          {
            nodeId: '9',
            parentId: '1',
            role: { value: 'textbox' },
            name: { value: 'Passwort' },
            value: { value: 'geheim' },
            backendDOMNodeId: 9
          }
        ]
      },
      'DOM.getBoxModel': { model: { border: [0, 0, 100, 0, 100, 20, 0, 20] } },
      'DOM.pushNodesByBackendIdsToFrontend': { nodeIds: [12] },
      'CSS.getComputedStyleForNode': { computedStyle: [{ name: 'display', value: 'block' }] }
    }
    contents.debugger.sendCommand.mockImplementation(async (method: string) => answers[method] ?? {})
    const facts = await host.describe({ ...document, backendNodeId: 9 })
    expect(facts).toEqual({
      role: 'textbox',
      name: 'Passwort',
      testId: 'passwort',
      ancestors: [{ role: 'form', name: 'Anmelden' }],
      box: { x: 0, y: 0, width: 100, height: 20 },
      styles: { display: 'block' }
    })
    expect(JSON.stringify(facts)).not.toContain('geheim')
    expect(contents.debugger.sendCommand).toHaveBeenCalledWith('CSS.getComputedStyleForNode', { nodeId: 12 })
    // DOM und CSS je Dokument nur einmal einschalten.
    await host.describe({ ...document, backendNodeId: 9 })
    const enables = contents.debugger.sendCommand.mock.calls.filter(([method]) => method === 'CSS.enable')
    expect(enables).toHaveLength(1)
  })
})

describe('View-Adapter: Esc und Schließen', () => {
  it('fängt Esc im Gast ab, gibt der App den Fokus und meldet escape; andere Tasten bleiben im Gast', async () => {
    const { open, view, window, events } = setup()
    await open()
    const escape = { preventDefault: vi.fn() }
    view().webContents.emit('before-input-event', escape, { type: 'keyDown', key: 'Escape' })
    expect(escape.preventDefault).toHaveBeenCalledOnce()
    expect(window.webContents.focus).toHaveBeenCalledOnce()
    expect(events.at(-1)).toEqual({ kind: 'escape', tabId: 't1' })
    const letter = { preventDefault: vi.fn() }
    view().webContents.emit('before-input-event', letter, { type: 'keyDown', key: 'a' })
    view().webContents.emit('before-input-event', letter, { type: 'keyUp', key: 'Escape' })
    expect(letter.preventDefault).not.toHaveBeenCalled()
  })

  it('schließt in fester Reihenfolge ohne beforeunload und wartet auf destroyed', async () => {
    const { host, open, view, order, events } = setup()
    await open()
    host.place('t1', shown(1))
    const contents = view().webContents
    contents.order.length = 0
    await host.close('t1')
    order.splice(0, order.indexOf('remove'))
    expect([contents.order[0], order[0], contents.order[1]]).toEqual(['detach', 'remove', 'close'])
    expect(contents.close).toHaveBeenCalledWith()
    expect(events.at(-1)).toEqual({ kind: 'closed', tabId: 't1' })
    // Der eigene Abbau meldet keinen gelösten Debugger.
    expect(events.filter((event) => event.kind === 'debugger-detached')).toEqual([])
    await host.close('t1')
    expect(contents.close).toHaveBeenCalledOnce()
  })

  it('schließt alle Gäste eines Fensters, auch wenn das Fenster schon weg ist', async () => {
    const { host, open, view, window, closeWindow } = setup()
    await open('t1')
    host.place('t1', shown(1))
    await open('t2')
    closeWindow()
    await host.closeScope(owner)
    expect(electron.views.every((found) => found.webContents.destroyed)).toBe(true)
    expect(window.contentView.removeChildView).not.toHaveBeenCalled()
    expect(host.isGuest({ id: view().webContents.id })).toBe(false)
  })

  it('gibt nach 2 s auf, wenn destroyed nicht kommt', async () => {
    const { host, open, view } = setup()
    await open()
    view().webContents.close.mockImplementationOnce(() => {})
    vi.useFakeTimers()
    const closing = host.close('t1')
    await vi.advanceTimersByTimeAsync(2000)
    await expect(closing).resolves.toBeUndefined()
  })

  it('meldet closed und gibt die Partition frei, wenn der Gast von selbst endet', async () => {
    const { host, open, view, events } = setup()
    await open()
    view().webContents.destroyed = true
    view().webContents.emit('destroyed')
    await vi.waitFor(() => expect(events.at(-1)).toEqual({ kind: 'closed', tabId: 't1' }))
    expect(electron.sessions.get('studio:1:http://localhost:5173')!.clearStorageData).toHaveBeenCalledOnce()
    expect(await host.freeze('t1')).toEqual({ reason: 'gone' })
  })
})
