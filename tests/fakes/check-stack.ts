/**
 * Der Prüfweg ganz (agent-driven-interactions/62): echtes Gateway mit Testuhr, echte Prüftab-Freigaben, echtes
 * Browser-Studio mit dem Fake-Host (anhaltbar über `host.hold()`), ein Prüftab `c1` und eine Nutzeransicht `u1`
 * im Fenster 1. Nur isolierte Testdaten: keine Session, kein Konto, kein Netz.
 */
import { vi } from 'vitest'
import { createBrowserStudio, createSourceResolver } from '../../src/main/browser'
import { createConnectionScopes } from '../../src/main/page/connection-scope'
import type { AppData } from '../../src/main/ports/app-data'
import { createCheckApprovals } from '../../src/main/studio/check-approvals'
import { createToolGateway } from '../../src/main/studio/tool-gateway'
import type { AbsolutePath, SessionId } from '../../src/shared/brands'
import { pathPlatformFor } from '../../src/shared/path-containment'
import type { CheckScope } from '../../src/shared/studio/check-tab'
import { fakeBrowserHost, type FakeElement } from './browser-host'
import { fakeCaptureStore } from './capture-store'
import { fakeFileWatcher } from './file-watcher'
import { fakePage } from './connection'

const noAppData = {
  read: () => undefined,
  readChecked: () => undefined,
  setKey() {},
  update() {}
} as unknown as AppData

/** Eine Seite mit Textfeld, Kennwort, Auswahlliste (ein Name doppelt) und einem Element außerhalb des Viewports. */
export const CHECK_FIELDS: readonly FakeElement[] = [
  { backendNodeId: 1, role: 'button', name: 'Speichern', box: { x: 0, y: 0, width: 100, height: 30 } },
  { backendNodeId: 2, role: 'textbox', name: 'Name', box: { x: 0, y: 40, width: 200, height: 30 }, field: 'text' },
  {
    backendNodeId: 3,
    role: 'textbox',
    name: 'Kennwort',
    box: { x: 0, y: 80, width: 200, height: 30 },
    field: 'password'
  },
  {
    backendNodeId: 4,
    role: 'combobox',
    name: 'Land',
    box: { x: 0, y: 120, width: 200, height: 30 },
    field: 'select',
    options: ['Deutschland', 'Österreich', 'Schweiz', 'Schweiz ']
  },
  { backendNodeId: 5, role: 'list', name: 'Verlauf', box: { x: 0, y: 2000, width: 390, height: 400 } }
]

export async function checkStack(session: SessionId, env: AbsolutePath) {
  let now = 1_000
  const host = fakeBrowserHost()
  host.setPage(CHECK_FIELDS)
  const studio = createBrowserStudio({
    host,
    captureStore: fakeCaptureStore(),
    appData: noAppData,
    scopeOf: createConnectionScopes(vi.fn()).scopeOf,
    log: { error: vi.fn() },
    watcher: fakeFileWatcher(),
    resolve: createSourceResolver({
      environmentOf: () => env,
      registeredOrigin: async () => ({}),
      fileRoot: async () => env
    })
  })
  const owner = fakePage(1)
  const dev = { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' } as const
  await studio.openTab(owner, { tabId: 'c1', source: dev, check: true })
  studio.place(owner, 'c1', { generation: 1, rect: { x: 0, y: 0, width: 390, height: 844 } })
  await studio.openTab(owner, { tabId: 'u1', source: dev })
  studio.place(owner, 'u1', { generation: 1, rect: { x: 400, y: 0, width: 800, height: 600 } })
  const recordCheck = vi.fn()
  const gateway = createToolGateway({
    now: () => now,
    token: () => `token-${now}`,
    platform: pathPlatformFor('win32'),
    pidOf: async () => undefined,
    report: async () => ({ ok: true }),
    check: (grant, tool, input, serial) => approvals.check(grant, tool, input, serial),
    approvalEnded: (grant) => approvals.ended(grant)
  })
  const grants = new Map<SessionId, string>()
  /** Ein neuer Start der Session: neues Token, neue Verbindung; der alte Grant ist ersetzt. */
  async function start(who: SessionId = session) {
    const old = grants.get(who)
    if (old) gateway.revoke(old, 'superseded')
    const issued = gateway.issue({ key: who, environment: env, root: env, session: who })
    grants.set(who, issued.grant.id)
    const peer = gateway.connect()
    await peer.receive({ id: 0, op: 'redeem', token: issued.token, pid: 1, ppid: 2, cwd: env })
    return {
      grant: issued.grant,
      peer,
      call: (tool: string, input: object = {}) => peer.receive({ id: 1, op: 'call', tool, input })
    }
  }
  const approvals = createCheckApprovals({
    tool: {
      grantOf: (id, environment) => (environment === env ? grants.get(id) : undefined),
      approvals: gateway,
      recordCheck
    },
    checkTab: (tabId) => studio.checkTab(tabId),
    closeTab: (tabOwner, tabId) => studio.closeTab(tabOwner, tabId),
    run: (tabId, root, name, input, allowed) => studio.runCheck(tabId, root, name, input as never, allowed),
    onHostEvent: (listener) => host.on(listener),
    onScopeEnd: () => {},
    timer: () => ({ dispose() {} }),
    now: () => now
  })
  return {
    host,
    studio,
    owner,
    gateway,
    approvals,
    recordCheck,
    start,
    approve: (scope: CheckScope, who: SessionId = session) =>
      approvals.approve(owner, { session: who, tabId: 'c1', scope }, env),
    advance: (ms: number) => (now += ms),
    /** Was als Eingabe die Seite erreichte. */
    inputs: () => host.calls.filter((call) => call.startsWith('interact') || call.startsWith('press'))
  }
}
