/**
 * Der Browser-Host (Port `BrowserHost`) für Tests, von Hand bedient
 * (design-studio/09): dieselben Gründe und Dokumentgenerationen wie der Adapter
 * aus Ticket 10. Der Test löst aus, was sonst der Gast täte: Absturz, Esc im
 * Gast, eine abgewiesene Adresse, einen nicht erreichbaren Dev-Server.
 */
import { MAX_BROWSER_TABS, type BrowserHostEvent, type BrowserReason } from '../../src/shared/browser'
import type { Refused } from '../../src/shared/file-problem'
import type {
  BrowserHost,
  BrowserOwner,
  DocumentRef,
  FrozenId,
  Geometry,
  GuestAddress
} from '../../src/main/ports/browser-host'

interface FakeTab {
  readonly owner: number
  readonly slot: number
  epoch: number
  history: GuestAddress[]
  index: number
  crashed: boolean
  frozen: FrozenId | undefined
  hidden: boolean
  geometry: Geometry | undefined
}

export interface FakeBrowserHost extends BrowserHost {
  /** Jeder Aufruf in Reihenfolge, etwa `freeze t1`, `hide t1 f1`, `thaw t1`. */
  readonly calls: string[]
  /** Die angenommenen Geometrien je Tab (ältere Generationen sind verworfen). */
  placements(tabId: string): Geometry[]
  /** Die offenen Tabs mit ihrem Platz. */
  tabs(): { tabId: string; owner: number; slot: number; epoch: number }[]
  /** Adressen, deren Laden mit `reason` scheitert, etwa `blocked-origin` oder `failed` (Dev-Server aus). */
  reject(match: (address: GuestAddress) => boolean, reason: BrowserReason): void
  /** Der Renderer des Tabs stürzt ab. */
  crash(tabId: string): void
  /** Esc im Gast. */
  escape(tabId: string): void
  /** Der Debugger löst sich. */
  detach(tabId: string): void
  /** Ein Link in der Seite: ein neues Dokument im Verlauf des Gastes, ohne Aufruf von außen. */
  follow(tabId: string, address: GuestAddress): void
}

interface FakeOptions {
  /** Nach einem Absturz antworten Aufrufe an CDP nie (wie ein Adapter ohne Schutz). */
  hangsAfterCrash?: boolean
}

const refused = <R extends BrowserReason>(reason: R): Refused<R> => ({ reason })

/** Die Adresse des Dokuments: eine Datei als Pfad relativ zur Umgebung, eine URL ganz. */
const addressOf = (address: GuestAddress): string =>
  address.kind === 'file' ? address.entry : `${address.origin}${address.route}`

export function fakeBrowserHost({ hangsAfterCrash = false }: FakeOptions = {}): FakeBrowserHost {
  const tabs = new Map<string, FakeTab>()
  const placed = new Map<string, Geometry[]>()
  const listeners = new Set<(event: BrowserHostEvent) => void>()
  const rejections: { match: (address: GuestAddress) => boolean; reason: BrowserReason }[] = []
  const calls: string[] = []
  let frozenCount = 0

  const emit = (event: BrowserHostEvent): void => {
    for (const listener of [...listeners]) listener(event)
  }
  const rejection = (address: GuestAddress) => rejections.find(({ match }) => match(address))?.reason

  function commit(tabId: string, tab: FakeTab): DocumentRef {
    tab.epoch += 1
    tab.crashed = false
    const document = { tabId, documentEpoch: tab.epoch }
    const address = tab.history[tab.index]
    emit({ kind: 'loading', tabId, loading: true })
    emit({
      kind: 'document',
      document,
      url: address ? addressOf(address) : '',
      title: '',
      canGoBack: tab.index > 0,
      canGoForward: tab.index < tab.history.length - 1
    })
    emit({ kind: 'loading', tabId, loading: false })
    return document
  }

  /** Eine Abfrage über CDP: abgestürzt, hängend oder für eine alte Generation. */
  function cdp<T>(document: DocumentRef, answer: (tab: FakeTab) => T | Refused<BrowserReason>) {
    const tab = tabs.get(document.tabId)
    if (!tab) return Promise.resolve(refused('gone'))
    if (tab.crashed) return hangsAfterCrash ? new Promise<never>(() => {}) : Promise.resolve(refused('crashed'))
    if (document.documentEpoch !== tab.epoch) return Promise.resolve(refused('stale-document'))
    return Promise.resolve(answer(tab))
  }

  function close(tabId: string): void {
    if (!tabs.delete(tabId)) return
    emit({ kind: 'closed', tabId })
  }

  return {
    calls,
    placements: (tabId) => placed.get(tabId) ?? [],
    tabs: () => [...tabs].map(([tabId, tab]) => ({ tabId, owner: tab.owner, slot: tab.slot, epoch: tab.epoch })),
    reject(match, reason) {
      rejections.push({ match, reason })
    },
    crash(tabId) {
      const tab = tabs.get(tabId)
      if (!tab) return
      tab.crashed = true
      emit({ kind: 'crashed', tabId })
    },
    escape: (tabId) => emit({ kind: 'escape', tabId }),
    detach: (tabId) => emit({ kind: 'debugger-detached', tabId }),
    follow(tabId, address) {
      const tab = tabs.get(tabId)
      if (!tab) return
      tab.history = [...tab.history.slice(0, tab.index + 1), address]
      tab.index = tab.history.length - 1
      commit(tabId, tab)
    },

    async open(owner: BrowserOwner, { tabId, slot, address }) {
      calls.push(`open ${tabId}`)
      if (tabs.has(tabId)) return refused('failed')
      const own = [...tabs.values()].filter((tab) => tab.owner === owner.id)
      if (own.length >= MAX_BROWSER_TABS) return refused('limit')
      const reason = rejection(address)
      if (reason) return refused(reason)
      const tab: FakeTab = {
        owner: owner.id,
        slot,
        epoch: 0,
        history: [address],
        index: 0,
        crashed: false,
        frozen: undefined,
        hidden: false,
        geometry: undefined
      }
      tabs.set(tabId, tab)
      return commit(tabId, tab)
    },
    async navigate(tabId, action) {
      calls.push(`navigate ${tabId} ${action.kind}`)
      const tab = tabs.get(tabId)
      if (!tab) return refused('gone')
      if (action.kind === 'stop') {
        emit({ kind: 'loading', tabId, loading: false })
        return { tabId, documentEpoch: tab.epoch }
      }
      if (action.kind === 'load') {
        const reason = rejection(action.address)
        if (reason) return refused(reason)
        tab.history = [...tab.history.slice(0, tab.index + 1), action.address]
        tab.index = tab.history.length - 1
      } else if (action.kind === 'back' || action.kind === 'forward') {
        const next = tab.index + (action.kind === 'back' ? -1 : 1)
        if (next < 0 || next >= tab.history.length) return refused('failed')
        tab.index = next
      }
      const address = tab.history[tab.index]
      const reason = address && rejection(address)
      return reason ? refused(reason) : commit(tabId, tab)
    },
    place(tabId, geometry) {
      const tab = tabs.get(tabId)
      if (!tab || (tab.geometry && tab.geometry.generation >= geometry.generation)) return
      tab.geometry = geometry
      placed.set(tabId, [...(placed.get(tabId) ?? []), geometry])
    },
    freeze(tabId) {
      calls.push(`freeze ${tabId}`)
      const tab = tabs.get(tabId)
      if (!tab) return Promise.resolve(refused('gone'))
      if (tab.frozen) return Promise.resolve(refused('busy'))
      return cdp({ tabId, documentEpoch: tab.epoch }, () => {
        if (!tab.geometry || !('rect' in tab.geometry)) return refused('hidden')
        tab.frozen = `f${++frozenCount}`
        const { width, height } = tab.geometry.rect
        return {
          frozenId: tab.frozen,
          document: { tabId, documentEpoch: tab.epoch },
          size: { width, height },
          jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
        }
      })
    },
    hide(tabId, frozenId) {
      calls.push(`hide ${tabId} ${frozenId}`)
      const tab = tabs.get(tabId)
      if (tab?.frozen === frozenId) tab.hidden = true
    },
    thaw(tabId) {
      calls.push(`thaw ${tabId}`)
      const tab = tabs.get(tabId)
      if (!tab) return
      tab.frozen = undefined
      tab.hidden = false
    },
    hitTest: (document) => cdp(document, () => ({ ...document, backendNodeId: 1 })),
    describe: (node) =>
      cdp(node, () => ({
        role: 'button',
        name: 'Kunde anlegen',
        ancestors: [{ role: 'main', name: '' }],
        box: { x: 0, y: 0, width: 100, height: 30 },
        styles: { display: 'inline-flex' }
      })),
    capture: (document, clip) =>
      cdp(document, (tab) =>
        tab.hidden
          ? refused('hidden')
          : { png: new Uint8Array([0x89]), size: { width: clip.width, height: clip.height } }
      ),
    focusHost(tabId) {
      calls.push(`focus ${tabId}`)
    },
    async close(tabId) {
      calls.push(`close ${tabId}`)
      close(tabId)
    },
    async closeScope(owner) {
      calls.push(`close-scope ${owner.id}`)
      for (const [tabId, tab] of [...tabs]) if (tab.owner === owner.id) close(tabId)
    },
    on(listener) {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    isGuest: () => false
  }
}
