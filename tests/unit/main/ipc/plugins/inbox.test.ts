/**
 * Der Haupt-Teil der Inbox (erweiterungen/08): Er steht in `mainPlugins`, baut seine Dienste selbst (`provides`),
 * meldet seine fünf Vertragsbereiche an und reicht seine Beiträge (Tray, Beenden, Sessions, Hintergrund,
 * Zustellung) in die Behälter; mit dem Bereich der Erweiterung enden ihre Routen.
 */
import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { mainPlugins } from '@src/main/ipc/plugins'
import { mainPluginStarter } from '@src/main/ipc/plugins/define'
import { inboxMain, inboxNotice } from '@src/main/ipc/plugins/inbox'
import type { MainContributions } from '@src/main/ipc/plugins/contributions'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { messages } from '@src/shared/i18n/current'
import { contractOf } from '@src/shared/plugins/registry'
import { routeHarness } from '@tests/support/route-harness'

/** Die kleinsten Teile: Die Dienste halten sie nur, bis eine Anfrage kommt. */
/** Eine Zeile im Journal: eine Zustellung mit ihrer Session (wie `agent-inbox/claims.test.ts`). */
const line = JSON.stringify({
  version: 1,
  deliveries: [
    {
      id: randomUUID(),
      threadId: randomUUID(),
      messageId: randomUUID(),
      recipient: 'reviewer',
      status: 'completed',
      attempt: 1,
      updatedAt: 10,
      sessionId: 'inbox-session',
      correlationId: randomUUID(),
      responseId: randomUUID(),
      fingerprint: 'f',
      checkout: null,
      delegated: false,
      round: false,
      approved: true
    }
  ]
})
const lines = [line]
/** Das Journal der Inbox: Vor dem Start liest sie es nur (`inspect`), geöffnet wird es erst, wenn sie startet (erweiterungen/19). */
const journal = vi.fn(() =>
  Object.assign(async () => ({ reason: 'unavailable' as const }), {
    inspect: vi.fn(async function* () {
      yield* lines
    })
  })
)
/** Der Host der Inbox: Ihn baut nur ihr Start. */
const inboxHost = vi.fn(() => undefined)

function parts() {
  return {
    ports: { inboxJournal: journal, inboxHost },
    policy: {},
    platform: { id: 'linux' },
    agentProvider: {},
    appFiles: { file: (name: string) => `/profil/${name}` },
    scopes: createConnectionScopes(() => {}),
    tray: { available: () => false, refresh: vi.fn() },
    log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
  } as unknown as Parameters<typeof inboxMain.routes>[1]['core']
}

/** Startet die Inbox über einen auslösenden Beitrag: Wer die Gespräche der Prüfung liest, startet sie. */
function activate(given: MainContributions | undefined): void {
  void given?.reviewInbox
}

function start() {
  const added = new Map<string, MainContributions>()
  const sink = { add: (id: string, given: MainContributions) => (added.set(id, given), { dispose: vi.fn() }) }
  let scope: { dispose(): void } | undefined
  let starter: ReturnType<typeof mainPluginStarter> | undefined
  const route = routeHarness((router) => {
    starter = mainPluginStarter([inboxMain], router, parts(), { error: vi.fn() }, { contributions: sink })
    const started = starter.start('inbox')
    scope = started?.ok ? started.scope : undefined
  })
  return { added, route, scope: scope!, starter: starter! }
}

describe('Haupt-Teil der Inbox (erweiterungen/08)', () => {
  it('steht in der Liste der Haupt-Teile', () => {
    expect(Object.values(mainPlugins).map(({ plugin }) => plugin.id)).toContain('inbox')
  })

  it('meldet jeden Kanal seiner fünf Vertragsbereiche genau einmal an', () => {
    const { route } = start()
    const channels = Object.values(contractOf([inboxMain.plugin])).flatMap((area) =>
      Object.values(area as Record<string, { kind: string; channel: string }>)
        .filter(({ kind }) => kind === 'request' || kind === 'message')
        .map(({ channel }) => channel)
    )
    expect(channels.length).toBeGreaterThan(0)
    for (const channel of channels) expect(route.registered.get(channel)).toBe(1)
  })

  it('bietet die Zustellung als Fähigkeit message-delivery an, ohne dafür zu starten (erweiterungen/26)', () => {
    inboxHost.mockClear()
    const offered = new Map<string, object>()
    const capabilities = {
      add: (_id: string, name: string, impl: object) => (offered.set(name, impl), { dispose: vi.fn() })
    }
    routeHarness((router) => {
      const starter = mainPluginStarter([inboxMain], router, parts(), { error: vi.fn() }, { capabilities })
      starter.start('inbox')
    })
    expect([...offered.keys()]).toEqual(['message-delivery'])
    expect(offered.get('message-delivery')).toEqual({ deliver: expect.any(Function) })
    expect(inboxHost).not.toHaveBeenCalled()
  })

  it('reicht seine Beiträge in die Behälter: Tray, Beenden, Sessions, Hintergrund', async () => {
    const { added } = start()
    const given = added.get('inbox')
    expect(Object.keys(given ?? {}).sort()).toEqual(
      [
        'closing',
        'environmentOpened',
        'keepsAlive',
        'ownSessions',
        'reviewInbox',
        'running',
        'tray',
        'trayArrived'
      ].sort()
    )
    // Ohne laufende Zustellung hält die Inbox nichts auf und hat noch keinen Tray-Abschnitt; ihre Sessions stehen im Journal.
    expect(given?.running?.()).toBe(0)
    expect(given?.keepsAlive?.()).toBe(false)
    expect([...((await given?.ownSessions?.()) ?? [])]).toEqual(['inbox-session'])
    expect(given?.tray?.()).toBeUndefined()
  })

  it('vor dem ersten Gebrauch baut sie keinen Dienst; ein auslösender Beitrag startet sie (erweiterungen/19)', () => {
    inboxHost.mockClear()
    const given = start().added.get('inbox')
    expect(given?.running?.()).toBe(0)
    expect(given?.keepsAlive?.()).toBe(false)
    expect(inboxHost).not.toHaveBeenCalled()
    activate(given)
    expect(inboxHost).toHaveBeenCalledOnce()
    activate(given)
    expect(inboxHost).toHaveBeenCalledOnce()
  })

  it('die Übersicht der Startseite fragt ihre Sessions, ohne dass sie startet: nur die Journale werden gelesen (erweiterungen/19)', async () => {
    inboxHost.mockClear()
    journal.mockClear()
    const given = start().added.get('inbox')
    // Die Startseite fragt je zuletzt geöffnetem Ordner (`sessions.overviews` → `hiddenSessionIds`).
    const before = [...((await given?.ownSessions?.()) ?? [])]
    expect(before).toEqual(['inbox-session'])
    expect([...((await given?.ownSessions?.()) ?? [])]).toEqual(before)
    expect(inboxHost).not.toHaveBeenCalled()
    const opened = journal.mock.results[0]?.value as ReturnType<typeof journal> | undefined
    expect(opened?.inspect).toHaveBeenCalledOnce()
    expect(given?.running?.()).toBe(0)
    // Gestartet antwortet die Zustellung selbst, mit denselben Sessions.
    activate(given)
    expect(inboxHost).toHaveBeenCalledOnce()
    expect([...((await given?.ownSessions?.()) ?? [])]).toEqual(before)
  })

  it('abgeschaltet schließt sie ihre Zustellung; ein neuer Start wartet, bis die Journale zu sind (erweiterungen/08)', async () => {
    const { scope, starter, added } = start()
    activate(added.get('inbox'))
    expect(starter.closing('inbox')).toBeUndefined()
    scope.dispose()
    const closing = starter.closing('inbox')
    expect(closing).toBeInstanceOf(Promise)
    await closing
    expect(starter.closing('inbox')).toBeUndefined()
  })

  it('nennt beim Beenden ihre laufenden Turns mit Texten aus ihrem Katalog (erweiterungen/08)', async () => {
    const given = start().added.get('inbox')
    activate(given)
    expect(given?.closing?.(1)).toBe('1 Inbox-Turn wird beendet.')
    expect(given?.closing?.(3)).toBe('3 Inbox-Turns werden beendet.')
  })

  it('Hinweis des Systems: Texte aus ihrem Katalog, angezeigt über den Port `systemNotice` (erweiterungen/08)', () => {
    const show = vi.fn()
    inboxNotice(show)(2)
    const text = messages().inboxAlerts
    expect(show).toHaveBeenCalledWith({ title: text.title, body: text.count(2) })
  })
})
