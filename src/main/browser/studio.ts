/**
 * Die Browser-Tabs des Studios im Hauptprozess (design-studio/09): welcher Tab
 * welchem Fenster gehört, welcher Platz (Partition je Fenster und Platz, Spike 03)
 * frei ist, der Stand je Gast mit Sequenznummer und was nach einem Neustart
 * zurückkommt. Electron kennt nur der Host (Port `BrowserHost`).
 */
import {
  MAX_BROWSER_TABS,
  applyHostEvent,
  emptyGuest,
  readStoredBrowserTabs,
  type BrowserReason,
  type GuestState,
  type StoredBrowserTabs,
  type TabId,
  type TabSource
} from '../../shared/browser'
import type { AbsolutePath } from '../../shared/brands'
import { browser } from '../../shared/contract/browser'
import type { Refused } from '../../shared/file-problem'
import { isRecord } from '../../shared/util/as-object'
import { publish } from '../page/publish'
import type { WindowScope } from '../page/window-scope'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { BrowserHost, DocumentRef, FrozenId, Geometry } from '../ports/browser-host'
import type { Disposable } from '../ports/disposable'
import type { Page } from '../ports/page'

type Owner = Pick<Page, 'id' | 'isDestroyed' | 'send'>

interface OwnedTab {
  owner: Owner
  slot: number
  guest: GuestState
  /** Der Verlauf, so weit der Hauptprozess ihn mitzählt: Der Port meldet keinen. */
  index: number
  length: number
}

type Opened = { documentEpoch: number } | Refused<BrowserReason>
type FrozenGuest = { frozenId: FrozenId; documentEpoch: number; jpeg: Uint8Array } | Refused<BrowserReason>

export interface BrowserStudio extends Disposable {
  openTab(owner: Owner, tab: { tabId: TabId; source: TabSource }): Promise<Opened>
  navigate(
    owner: Owner,
    tabId: TabId,
    action: { kind: 'load'; source: TabSource } | { kind: 'reload' | 'stop' }
  ): Promise<Opened>
  history(owner: Owner, tabId: TabId, direction: 'back' | 'forward'): Promise<Opened>
  closeTab(owner: Owner, tabId: TabId): Promise<void>
  place(owner: Owner, tabId: TabId, geometry: Geometry): void
  freeze(owner: Owner, tabId: TabId): Promise<FrozenGuest>
  hide(owner: Owner, tabId: TabId, frozenId: FrozenId): void
  thaw(owner: Owner, tabId: TabId): void
  restore(root: AbsolutePath): StoredBrowserTabs
  save(root: AbsolutePath, stored: StoredBrowserTabs): void
}

interface Dependencies {
  host: BrowserHost
  appData: AppData
  scopeOf(page: Pick<Page, 'id' | 'isDestroyed'>): WindowScope
  logError(operation: string, error: unknown): void
}

const gone: Refused<'gone'> = { reason: 'gone' }

export function createBrowserStudio({ host, appData, scopeOf, logError }: Dependencies): BrowserStudio {
  const tabs = new Map<TabId, OwnedTab>()
  /** Fenster, deren Bereich schon das Schließen ihrer Tabs trägt. */
  const tracked = new WeakSet<WindowScope>()
  let seq = 0

  function send(tab: OwnedTab): void {
    tab.guest = { ...tab.guest, canGoBack: tab.index > 0, canGoForward: tab.index < tab.length - 1 }
    publish(tab.owner, browser.snapshotChanged, { seq: ++seq, guest: tab.guest })
  }

  const listening = host.on((event) => {
    const tabId = 'document' in event ? event.document.tabId : event.tabId
    const tab = tabs.get(tabId)
    if (!tab) return
    if (event.kind === 'escape') return publish(tab.owner, browser.escape, { tabId })
    if (event.kind === 'closed') {
      tabs.delete(tabId)
      return publish(tab.owner, browser.closed, { tabId })
    }
    const next = applyHostEvent(tab.guest, event)
    if (!next) return
    tab.guest = next
    send(tab)
  })

  function owned(owner: Owner, tabId: TabId): OwnedTab | undefined {
    const tab = tabs.get(tabId)
    return tab && tab.owner.id === owner.id ? tab : undefined
  }

  function freeSlot(owner: Owner): number | undefined {
    const used = new Set([...tabs.values()].filter((tab) => tab.owner.id === owner.id).map((tab) => tab.slot))
    return Array.from({ length: MAX_BROWSER_TABS }, (_, slot) => slot).find((slot) => !used.has(slot))
  }

  /** Das Ende des Fensterbereichs schließt seine Gäste: Das Fenster nimmt sie nicht mit (Spike 03). */
  function track(owner: Owner): void {
    const scope = scopeOf(owner)
    if (tracked.has(scope)) return
    tracked.add(scope)
    scope.own({
      dispose: () => {
        for (const [tabId, tab] of [...tabs]) if (tab.owner.id === owner.id) tabs.delete(tabId)
        host.closeScope(owner).catch((error: unknown) => logError('Browser-Tabs des Fensters schließen', error))
      }
    })
  }

  /** Nach einem Dokument: der Verlauf und die Generation stehen im Stand. */
  function settle(tab: OwnedTab, result: DocumentRef | Refused<BrowserReason>): Opened {
    if ('reason' in result) return result
    send(tab)
    return { documentEpoch: result.documentEpoch }
  }

  return {
    async openTab(owner, { tabId, source }) {
      if (tabs.has(tabId)) return { reason: 'failed' }
      const slot = freeSlot(owner)
      if (slot === undefined) return { reason: 'limit' }
      track(owner)
      const tab: OwnedTab = { owner, slot, guest: emptyGuest(tabId), index: 0, length: 1 }
      tabs.set(tabId, tab)
      const result = await host.open(owner, { tabId, slot, address: source })
      if ('reason' in result) tabs.delete(tabId)
      return settle(tab, result)
    },
    async navigate(owner, tabId, action) {
      const tab = owned(owner, tabId)
      if (!tab) return gone
      const result = await host.navigate(
        tabId,
        action.kind === 'load' ? { kind: 'load', address: action.source } : action
      )
      if (action.kind === 'load' && !('reason' in result)) {
        tab.index += 1
        tab.length = tab.index + 1
      }
      return settle(tab, result)
    },
    async history(owner, tabId, direction) {
      const tab = owned(owner, tabId)
      if (!tab) return gone
      const target = tab.index + (direction === 'back' ? -1 : 1)
      if (target < 0 || target >= tab.length) return { reason: 'failed' }
      const result = await host.navigate(tabId, { kind: direction })
      if (!('reason' in result)) tab.index = target
      return settle(tab, result)
    },
    async closeTab(owner, tabId) {
      if (!owned(owner, tabId)) return
      tabs.delete(tabId)
      await host.close(tabId)
    },
    place(owner, tabId, geometry) {
      if (owned(owner, tabId)) host.place(tabId, geometry)
    },
    async freeze(owner, tabId) {
      if (!owned(owner, tabId)) return gone
      const frozen = await host.freeze(tabId)
      if ('reason' in frozen) return frozen
      return { frozenId: frozen.frozenId, documentEpoch: frozen.document.documentEpoch, jpeg: frozen.jpeg }
    },
    hide(owner, tabId, frozenId) {
      if (owned(owner, tabId)) host.hide(tabId, frozenId)
    },
    thaw(owner, tabId) {
      if (owned(owner, tabId)) host.thaw(tabId)
    },
    restore(root) {
      try {
        const stored: unknown = appData.read(APP_FILES.browserTabs)
        return readStoredBrowserTabs(isRecord(stored) ? stored[root] : undefined)
      } catch (error) {
        logError('Browser-Tabs lesen', error)
        return readStoredBrowserTabs(undefined)
      }
    },
    save(root, stored) {
      try {
        appData.setKey(APP_FILES.browserTabs, root, stored.tabs.length ? stored : undefined)
      } catch (error) {
        logError('Browser-Tabs merken', error)
      }
    },
    dispose: () => listening.dispose()
  }
}
