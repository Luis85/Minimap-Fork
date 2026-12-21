/**
 * Der Haupt-Teil der Inbox (erweiterungen/08): Er steht in `mainPlugins`, baut seine Dienste selbst (`provides`),
 * meldet seine fünf Vertragsbereiche an und reicht seine Beiträge (Tray, Beenden, Sessions, Hintergrund,
 * Zustellung) in die Behälter; mit dem Bereich der Erweiterung enden ihre Routen.
 */
import { describe, expect, it, vi } from 'vitest'
import { mainPlugins } from '@src/main/ipc/plugins'
import { mainPluginStarter } from '@src/main/ipc/plugins/define'
import { inboxAgentDelivery, inboxMain, inboxNotice } from '@src/main/ipc/plugins/inbox'
import type { MainContributions } from '@src/main/ipc/plugins/contributions'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { messages } from '@src/shared/i18n/current'
import { contractOf } from '@src/shared/plugins/registry'
import { routeHarness } from '@tests/support/route-harness'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath } from '@src/shared/brands'
import { folderKey } from '@src/shared/path-containment'
import { memoryAppData } from '@tests/fakes/app-data'
import { createAutopilotDecisionStore } from '@src/main/adapters/app-data/decision-store'

/** Die kleinsten Teile: Die Dienste halten sie nur, bis eine Anfrage kommt. */
function parts(extra: Record<string, unknown> = {}) {
  return {
    ports: { inboxJournal: () => async () => ({ reason: 'unavailable' as const }) },
    policy: {},
    platform: { id: 'linux' },
    agentProvider: {},
    appFiles: { file: (name: string) => `/profil/${name}` },
    scopes: createConnectionScopes(() => {}),
    tray: { available: () => false, refresh: vi.fn() },
    log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
    ...extra
  } as unknown as Parameters<typeof inboxMain.routes>[1]
}

function start(extra: Record<string, unknown> = {}) {
  const added = new Map<string, MainContributions>()
  const sink = { add: (id: string, given: MainContributions) => (added.set(id, given), { dispose: vi.fn() }) }
  let scope: { dispose(): void } | undefined
  let starter: ReturnType<typeof mainPluginStarter> | undefined
  const route = routeHarness((router) => {
    starter = mainPluginStarter([inboxMain], router, parts(extra), { error: vi.fn() }, { contributions: sink })
    const started = starter.start('inbox')
    scope = started?.ok ? started.scope : undefined
  })
  return { added, route, scope: scope!, starter: starter! }
}

describe('Haupt-Teil der Inbox (erweiterungen/08)', () => {
  it('steht in der Liste der Haupt-Teile', () => {
    expect(mainPlugins.map(({ plugin }) => plugin.id)).toContain('inbox')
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

  it('reicht seine Beiträge in die Behälter: Tray, Beenden, Sessions, Hintergrund, Zustellung', async () => {
    const { added } = start()
    const given = added.get('inbox')
    expect(Object.keys(given ?? {}).sort()).toEqual(
      [
        'agentDelivery',
        'closing',
        'environmentOpened',
        // Übergabe einer Entscheidung über die Inbox (agent-driven-interactions/21).
        'handoverInbox',
        'keepsAlive',
        'ownSessions',
        'running',
        'tray',
        'trayArrived'
      ].sort()
    )
    // Ohne laufende Zustellung hält die Inbox nichts auf, hat keine eigenen Sessions und noch keinen Tray-Abschnitt.
    expect(given?.running?.()).toBe(0)
    expect(given?.keepsAlive?.()).toBe(false)
    expect([...((await given?.ownSessions?.()) ?? [])]).toEqual([])
    expect(given?.tray?.()).toBeUndefined()
  })

  it('abgeschaltet schließt sie ihre Zustellung; ein neuer Start wartet, bis die Journale zu sind (erweiterungen/08)', async () => {
    const { scope, starter } = start()
    expect(starter.closing('inbox')).toBeUndefined()
    scope.dispose()
    const closing = starter.closing('inbox')
    expect(closing).toBeInstanceOf(Promise)
    await closing
    expect(starter.closing('inbox')).toBeUndefined()
  })

  it('nennt beim Beenden ihre laufenden Turns mit Texten aus ihrem Katalog (erweiterungen/08)', () => {
    const given = start().added.get('inbox')
    expect(given?.closing?.(1)).toBe('1 Inbox-Turn wird beendet.')
    expect(given?.closing?.(3)).toBe('3 Inbox-Turns werden beendet.')
  })

  it('Hinweis des Systems: Texte aus ihrem Katalog, angezeigt über den Port `systemNotice` (erweiterungen/08)', () => {
    const show = vi.fn()
    inboxNotice(show)(2)
    const text = messages().inboxAlerts
    expect(show).toHaveBeenCalledWith({ title: text.title, body: text.count(2) })
  })

  it('folgt beim Öffnen der Umgebung ihren Entscheidungsläufen und fragt dabei `workflowDecisions` (Ticket 22)', async () => {
    const root = absolutePath('/repo')
    const run = {
      ticket: '.scratch/feature/issues/01.md',
      startedAt: 1,
      checkout: null,
      cwd: root,
      sessionId: 'session-1',
      actor: 'agent:orchestrator',
      interactionId: 'release-1',
      release: { field: 'optionId', values: ['yes'] },
      phase: 'active'
    }
    const { appData } = memoryAppData({
      [APP_FILES.autopilotDecisions]: { [folderKey(root, 'posix')]: [run] }
    })
    const verdict = vi.fn(async () => ({ kind: 'open', cause: 'missing' }) as const)
    const given = start({
      autopilotDecisions: createAutopilotDecisionStore(appData, { error: vi.fn() }, 'posix'),
      agentProvider: { sessions: { listAgents: vi.fn(), backgroundTurns: { stop: vi.fn(), resume: vi.fn() } } },
      terminals: {
        withBackgroundLease: (_id: unknown, work: () => Promise<unknown>) => work(),
        isAttached: () => false
      },
      registry: { focusedPage: () => undefined },
      watcher: { watch: () => ({ close() {}, dispose() {} }) },
      contributions: { workflowDecisions: () => ({ verdict }) }
    }).added.get('inbox')
    const opened = given?.environmentOpened?.(root)
    try {
      await vi.waitFor(() => expect(verdict).toHaveBeenCalledWith(root, 'release-1', run.release))
    } finally {
      opened?.dispose()
    }
  })

  it('meldet die blockierende Frage eines Autopilot-Laufs aus `decisionWaits` an (Ticket 22, Q94)', async () => {
    const root = absolutePath('/repo')
    const { appData, files } = memoryAppData()
    const stateOf = vi.fn(() => ({
      runs: [
        {
          ticket: '.scratch/f/issues/03.md',
          start: 500,
          result: 'running',
          sessionId: 'session-1',
          worktree: '/repo/w'
        }
      ]
    }))
    const given = start({
      autopilotDecisions: createAutopilotDecisionStore(appData, { error: vi.fn() }, 'posix'),
      autopilot: { stateOf },
      agentProvider: { sessions: { listAgents: vi.fn(), backgroundTurns: { stop: vi.fn(), resume: vi.fn() } } },
      terminals: {
        withBackgroundLease: (_id: unknown, work: () => Promise<unknown>) => work(),
        isAttached: () => false
      },
      contributions: { workflowDecisions: () => undefined }
    }).added.get('inbox')
    const interaction = { id: 'frage-1', purpose: 'decision', mode: 'blocking' }
    given?.decisionWaits?.({
      kind: 'waiting',
      caller: { environmentId: root, principal: 'claude', sessionId: 'session-1' },
      interaction
    } as unknown as Parameters<NonNullable<MainContributions['decisionWaits']>>[0])
    await vi.waitFor(() =>
      expect(files.get(APP_FILES.autopilotDecisions)).toEqual({
        [folderKey(root, 'posix')]: [
          expect.objectContaining({ sessionId: 'session-1', interactionId: 'frage-1', startedAt: 500 })
        ]
      })
    )
    expect(stateOf).toHaveBeenCalledWith(root)
  })

  it('die Zustellung eines Workflows nennt das angelegte Gespräch für die Ereignisse (architecture/127)', async () => {
    const done = vi.fn()
    const create = vi.fn(async () => ({ ok: true as const, id: 'gespraech' }))
    const deliver = inboxAgentDelivery({ create }, () => ({ done }))
    const target = 'agent:architekt'
    expect(await deliver('/projekte/demo' as never, { text: 'Bitte prüfen', target } as never)).toEqual({
      ok: true,
      threadId: 'gespraech'
    })
    expect(done).toHaveBeenLastCalledWith('gespraech')
    create.mockResolvedValueOnce({ reason: 'failed' } as never)
    await deliver('/projekte/demo' as never, { text: 'Nochmal', target } as never)
    expect(done).toHaveBeenLastCalledWith(undefined)
    create.mockRejectedValueOnce(new Error('weg'))
    await expect(deliver('/projekte/demo' as never, { text: 'Zuletzt', target } as never)).rejects.toThrow('weg')
    expect(done).toHaveBeenCalledTimes(3)
  })
})
