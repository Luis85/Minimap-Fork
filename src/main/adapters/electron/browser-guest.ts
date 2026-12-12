/**
 * Ein Gast des Studios: eine `WebContentsView` mit Debugger (design-studio/10,
 * ADR 0020, Spike 03). Hält Dokumentgeneration, Absturz, Lage und Einfrieren und
 * baut sich in fester Reihenfolge ab. Was mehrere Gäste betrifft (Tabs eines
 * Fensters, Partitionen), entscheidet `browser-host.ts`.
 */
import { WebContentsView, type BrowserWindow, type Session, type WebContents } from 'electron'
import type { BrowserHostEvent, BrowserReason, NodeRef, TabId, ViewportSize } from '../../../shared/browser'
import type { ElementAnchor, ElementCandidate, PageRect } from '../../../shared/browser-marking'
import type { Refused } from '../../../shared/file-problem'
import type {
  BrowserOwner,
  CaptureBytes,
  CssPoint,
  CssRect,
  DocumentRef,
  ElementFacts,
  FrozenId,
  FrozenView,
  Geometry
} from '../../ports/browser-host'
import {
  CAPTURE_LIMIT_MS,
  CDP_LIMIT_MS,
  createCdpGate,
  elementFacts,
  isRefused,
  pngSize,
  type AxNode
} from './guest-cdp'
import { isNewerGeometry, placementOf, shownPart, type DeviceMetrics } from './guest-geometry'
import { createMarking } from './guest-marking'

/** So lange wartet eine Navigation auf ihr Dokument; ein langsamer Dev-Server braucht Zeit. */
const NAVIGATION_LIMIT_MS = 30_000
/** So lange wartet das Schließen auf `destroyed` (Spike 03: 1–2 ms). */
const DESTROY_LIMIT_MS = 2000
/** Chromium: Navigation abgebrochen, etwa durch eine neue oder `stop`. */
const ERR_ABORTED = -3
/** Qualität der Aufnahme beim Einfrieren (Spike 03: JPEG 85 statt PNG, 50 ms schneller). */
const JPEG_QUALITY = 85

type Answer<T> = T | Refused<BrowserReason>

export interface GuestOptions {
  tabId: TabId
  owner: BrowserOwner
  session: Session
  /** Die Generation, ab der der Gast zählt (ein ersetzter Gast setzt fort). */
  startEpoch: number
  windowOf(owner: BrowserOwner): Pick<BrowserWindow, 'contentView' | 'webContents'> | undefined
  emit(event: BrowserHostEvent): void
  /** Die WebContents endeten, ohne dass `close` lief. */
  onGone(): void
  /** Nach jedem Anhängen des Debuggers (erstes Laden, nach dem Lösen): Abfangregeln aus Ticket 11. */
  onDebuggerAttached(contents: WebContents): void
}

export interface Guest {
  /** Die Kennung der WebContents des Gastes. */
  readonly id: number
  readonly contents: WebContents
  epoch(): number
  geometry(): Geometry | undefined
  load(url: string): Promise<Answer<DocumentRef>>
  navigate(kind: 'back' | 'forward' | 'reload' | 'stop'): Promise<Answer<DocumentRef>>
  place(geometry: Geometry): void
  freeze(): Promise<Answer<FrozenView>>
  hide(frozenId: FrozenId): void
  thaw(): void
  hitTest(document: DocumentRef, point: CssPoint): Promise<Answer<NodeRef>>
  describe(node: NodeRef): Promise<Answer<ElementFacts>>
  outline(node: NodeRef): Promise<Answer<PageRect>>
  anchor(node: NodeRef): Promise<Answer<{ anchor: ElementAnchor; box: PageRect }>>
  candidates(document: DocumentRef): Promise<Answer<ElementCandidate[]>>
  capture(document: DocumentRef, clip: CssRect): Promise<Answer<CaptureBytes>>
  focusHost(): void
  /** Debugger lösen, abnehmen, schließen ohne `beforeunload`, auf `destroyed` warten. */
  close(): Promise<void>
}

const refused = <R extends BrowserReason>(reason: R): Refused<R> => ({ reason })

export function createGuest(options: GuestOptions): Guest {
  const { tabId, owner } = options
  const view = new WebContentsView({
    webPreferences: { session: options.session, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  const contents = view.webContents
  const history = contents.navigationHistory
  const id = contents.id
  const gate = createCdpGate()
  let epoch = options.startEpoch
  let crashed = false
  let debuggerReady = false
  let ended = false
  let closing: Promise<void> | undefined
  let placement: Geometry | undefined
  let placed = false
  let visible = true
  let frozen: FrozenId | undefined
  let frozenCount = 0
  /** Die Generation, für die DOM und CSS eingeschaltet und das Dokument geholt sind. */
  let domEpoch = -1
  /**
   * Die Emulation, die der Gast hat (design-studio/12): `none` ohne, sonst ihre
   * Parameter als Text; `undefined`, wenn sie unbekannt ist (nach Absturz oder
   * abgewiesenem Aufruf), dann wird sie beim nächsten Mal gesetzt.
   */
  let emulated: string | undefined = 'none'
  let metrics: DeviceMetrics | undefined
  /** Die Größe der View in DIP: ohne Emulation die Layoutgröße der Seite. */
  let viewSize: ViewportSize = { width: 0, height: 0 }
  /** Die Layoutgröße der Seite in CSS-Pixeln (der Gast hat keinen eigenen Zoom). */
  const pageViewport = (): ViewportSize =>
    metrics ? { width: metrics.width, height: metrics.height } : { width: viewSize.width, height: viewSize.height }

  const ref = (): DocumentRef => ({ tabId, documentEpoch: epoch })

  function emitDocument(url: string): void {
    // Ein Titel oder Sprung in der Seite nach einem Absturz ist kein neues Dokument.
    if (crashed) return
    options.emit({
      kind: 'document',
      document: ref(),
      url,
      title: contents.getTitle(),
      canGoBack: history.canGoBack(),
      canGoForward: history.canGoForward()
    })
  }

  /** S16: ab dem ersten Laden; ein zweites Anhängen scheitert, dann fehlt CDP. */
  function attachDebugger(): void {
    if (contents.debugger.isAttached()) {
      debuggerReady = true
      return
    }
    try {
      contents.debugger.attach('1.3')
      debuggerReady = true
    } catch {
      debuggerReady = false
      options.emit({ kind: 'debugger-detached', tabId })
      return
    }
    // Ein neuer Debugger hat keine Emulation: Das Lösen hebt sie auf.
    emulated = 'none'
    options.onDebuggerAttached(contents)
    emulate()
  }

  /**
   * Bringt die Emulation des Gastes auf `metrics` (Weg und Begründung:
   * `placementOf` in `guest-geometry.ts`). Nicht nach einem Absturz (der Aufruf
   * hinge) und nicht ohne Debugger; beides setzt sie danach neu.
   */
  function emulate(): void {
    const wanted = metrics ? JSON.stringify(metrics) : 'none'
    if (ended || crashed || !debuggerReady || emulated === wanted) return
    emulated = wanted
    const [method, params] = metrics
      ? (['Emulation.setDeviceMetricsOverride', metrics] as const)
      : (['Emulation.clearDeviceMetricsOverride', {}] as const)
    void gate
      .run(() => contents.debugger.sendCommand(method, params) as Promise<object>, CDP_LIMIT_MS)
      .then((answer) => {
        if (isRefused(answer) && emulated === wanted) emulated = undefined
      })
  }

  function focusHost(): void {
    options.windowOf(owner)?.webContents.focus()
  }

  contents.debugger.on('detach', () => {
    if (ended) return
    debuggerReady = false
    gate.abort('capability-unavailable')
    options.emit({ kind: 'debugger-detached', tabId })
  })
  contents.on('did-navigate', (_event, url) => {
    epoch += 1
    crashed = false
    emitDocument(url)
    emulate()
  })
  contents.on('did-navigate-in-page', (_event, url, isMainFrame) => {
    if (isMainFrame) emitDocument(url)
  })
  contents.on('page-title-updated', () => emitDocument(contents.getURL()))
  contents.on('did-start-loading', () => options.emit({ kind: 'loading', tabId, loading: true }))
  contents.on('did-stop-loading', () => options.emit({ kind: 'loading', tabId, loading: false }))
  // Nach einem Absturz bleibt der Debugger „angehängt“, Befehle hängen aber (Spike 03).
  contents.on('render-process-gone', () => {
    crashed = true
    epoch += 1
    frozen = undefined
    emulated = undefined
    gate.abort('crashed')
    options.emit({ kind: 'crashed', tabId })
  })
  // Esc im Gast landet sonst nur im Gast (Spike 03, Fokus).
  contents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'Escape') return
    event.preventDefault()
    focusHost()
    options.emit({ kind: 'escape', tabId })
  })
  contents.on('destroyed', () => {
    if (ended) return
    ended = true
    gate.abort('gone')
    options.onGone()
  })
  attachDebugger()

  /** Wartet auf das Dokument einer Navigation, ihr Scheitern oder ihr Ende ohne neues Dokument. */
  function settle(start: () => void): Promise<Answer<DocumentRef>> {
    return new Promise((resolve) => {
      const current = () => done(ref())
      const inPage = (_event: unknown, _url: string, isMainFrame: boolean) => {
        if (isMainFrame) current()
      }
      const failed = (_event: unknown, code: number, _text: string, _url: string, isMainFrame: boolean) => {
        if (isMainFrame && code !== ERR_ABORTED) done(refused('failed'))
      }
      const crash = () => done(refused('crashed'))
      const gone = () => done(refused('gone'))
      const timer = setTimeout(() => done(refused('timeout')), NAVIGATION_LIMIT_MS)
      function done(answer: Answer<DocumentRef>): void {
        clearTimeout(timer)
        contents.off('did-navigate', current)
        contents.off('did-navigate-in-page', inPage)
        contents.off('did-fail-load', failed)
        contents.off('did-stop-loading', current)
        contents.off('render-process-gone', crash)
        contents.off('destroyed', gone)
        resolve(answer)
      }
      contents.on('did-navigate', current)
      contents.on('did-navigate-in-page', inPage)
      contents.on('did-fail-load', failed)
      contents.on('did-stop-loading', current)
      contents.on('render-process-gone', crash)
      contents.on('destroyed', gone)
      try {
        start()
      } catch {
        done(refused('failed'))
      }
    })
  }

  function apply(): void {
    const window = options.windowOf(owner)
    if (!window || !placement) return
    if (!('rect' in placement)) {
      if (placed) window.contentView.removeChildView(view)
      placed = false
      return
    }
    const placing = placementOf(placement.rect, window.webContents.getZoomFactor(), placement.layout)
    view.setBounds(placing.bounds)
    viewSize = { width: placing.bounds.width, height: placing.bounds.height }
    metrics = placing.metrics
    emulate()
    if (!placed) window.contentView.addChildView(view)
    placed = true
  }

  /** Ob eine Abfrage an den Gast gehen darf; ein abgenommener (inaktiver) Tab bekommt keine. */
  function queryable(document: DocumentRef): Refused<BrowserReason> | undefined {
    if (ended) return refused('gone')
    if (crashed) return refused('crashed')
    if (document.documentEpoch !== epoch) return refused('stale-document')
    if (!debuggerReady) return refused('capability-unavailable')
    if (!placed) return refused('hidden')
    return undefined
  }

  async function command<T extends object>(
    document: DocumentRef,
    method: string,
    params: object,
    limitMs = CDP_LIMIT_MS
  ): Promise<Answer<T>> {
    const blocked = queryable(document)
    if (blocked) return blocked
    const answer = await gate.run(() => contents.debugger.sendCommand(method, params) as Promise<T>, limitMs)
    if (isRefused(answer)) return answer
    return document.documentEpoch === epoch ? answer : refused('stale-document')
  }

  /** DOM und CSS je Dokument einschalten und das Dokument holen (für `pushNodesByBackendIdsToFrontend`). */
  async function prepareDom(document: DocumentRef): Promise<Refused<BrowserReason> | undefined> {
    if (domEpoch === document.documentEpoch) return undefined
    for (const [method, params] of [
      ['DOM.enable', {}],
      ['CSS.enable', {}],
      ['DOM.getDocument', { depth: 0 }]
    ] as const) {
      const answer = await command(document, method, params)
      if (isRefused(answer)) return answer
    }
    domEpoch = document.documentEpoch
    return undefined
  }

  async function computedStyle(node: NodeRef): Promise<Answer<{ name: string; value: string }[]>> {
    const ready = await prepareDom(node)
    if (ready) return ready
    const pushed = await command<{ nodeIds: number[] }>(node, 'DOM.pushNodesByBackendIdsToFrontend', {
      backendNodeIds: [node.backendNodeId]
    })
    if (isRefused(pushed)) return pushed
    const style = await command<{ computedStyle: { name: string; value: string }[] }>(
      node,
      'CSS.getComputedStyleForNode',
      { nodeId: pushed.nodeIds[0] }
    )
    return isRefused(style) ? style : style.computedStyle
  }

  const marking = createMarking({ command, computedStyle, url: () => contents.getURL(), viewport: pageViewport })

  return {
    id,
    contents,
    epoch: () => epoch,
    geometry: () => placement,
    load(url) {
      if (ended) return Promise.resolve(refused('gone'))
      if (!debuggerReady) attachDebugger()
      return settle(() => void contents.loadURL(url).catch(() => undefined))
    },
    navigate(kind) {
      if (ended) return Promise.resolve(refused('gone'))
      switch (kind) {
        case 'stop':
          contents.stop()
          return Promise.resolve(ref())
        case 'reload':
          // Nach einem Absturz oder gelösten Debugger: wieder anhängen.
          if (!debuggerReady) attachDebugger()
          return settle(() => contents.reload())
        case 'back':
          return history.canGoBack() ? settle(() => history.goBack()) : Promise.resolve(refused('failed'))
        case 'forward':
          return history.canGoForward() ? settle(() => history.goForward()) : Promise.resolve(refused('failed'))
      }
    },
    place(geometry) {
      if (ended || !isNewerGeometry(placement, geometry)) return
      placement = geometry
      apply()
    },
    async freeze() {
      if (ended) return refused('gone')
      if (crashed) return refused('crashed')
      if (frozen) return refused('busy')
      if (!placed) return refused('hidden')
      const document = ref()
      const captured = await gate.run(() => contents.capturePage(), CAPTURE_LIMIT_MS)
      if (isRefused(captured)) return captured
      if (ended) return refused('gone')
      const part = shownPart(captured.getSize(), metrics, viewSize)
      const image = part ? captured.crop(part) : captured
      frozen = `f${++frozenCount}`
      return {
        frozenId: frozen,
        document,
        size: image.getSize(),
        viewport: pageViewport(),
        jpeg: new Uint8Array(image.toJPEG(JPEG_QUALITY))
      }
    },
    hide(frozenId) {
      if (ended || frozen !== frozenId) return
      view.setVisible(false)
      visible = false
      // Eine verborgene View mit Fokus ließe weder Gast noch App den Fokus (Spike 03).
      focusHost()
    },
    thaw() {
      frozen = undefined
      if (ended || visible) return
      view.setVisible(true)
      visible = true
    },
    hitTest: marking.hitTest,
    outline: marking.outline,
    anchor: marking.anchor,
    candidates: marking.candidates,
    async describe(node) {
      const params = { backendNodeId: node.backendNodeId }
      const described = await command<{ node: { localName?: string; attributes?: string[] } }>(
        node,
        'DOM.describeNode',
        params
      )
      if (isRefused(described)) return described
      const ax = await command<{ nodes: AxNode[] }>(node, 'Accessibility.getPartialAXTree', {
        ...params,
        fetchRelatives: true
      })
      if (isRefused(ax)) return ax
      const box = await command<{ model: { border: number[] } }>(node, 'DOM.getBoxModel', params)
      if (isRefused(box)) return box
      const computed = await computedStyle(node)
      if (isRefused(computed)) return computed
      return elementFacts({
        backendNodeId: node.backendNodeId,
        node: described.node,
        axNodes: ax.nodes,
        border: box.model.border,
        computed
      })
    },
    async capture(document, clip) {
      const blocked = queryable(document)
      if (blocked) return blocked
      // Bei verborgener View hängt `Page.captureScreenshot` (Spike 03): nie rufen.
      if (!visible) return refused('hidden')
      const shot = await command<{ data: string }>(
        document,
        'Page.captureScreenshot',
        { format: 'png', clip: { ...clip, scale: 1 } },
        CAPTURE_LIMIT_MS
      )
      if (isRefused(shot)) return shot
      const png = new Uint8Array(Buffer.from(shot.data, 'base64'))
      return { png, size: pngSize(png) }
    },
    focusHost,
    close() {
      closing ??= teardown()
      return closing
    }
  }

  async function teardown(): Promise<void> {
    const wasEnded = ended
    ended = true
    gate.abort('gone')
    if (wasEnded || contents.isDestroyed()) return
    try {
      if (contents.debugger.isAttached()) contents.debugger.detach()
    } catch {
      // Schon gelöst: weiter mit dem Abbau.
    }
    try {
      const window = options.windowOf(owner)
      if (placed && window) window.contentView.removeChildView(view)
    } catch {
      // Das Fenster endet gerade: Der Gast wird trotzdem geschlossen.
    }
    placed = false
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, DESTROY_LIMIT_MS)
      contents.once('destroyed', () => {
        clearTimeout(timer)
        resolve()
      })
      contents.close()
    })
  }
}
