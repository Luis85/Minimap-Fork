/**
 * Der Haupt-Teil der Interaktionsseiten (wie die Inbox, erweiterungen/08): Er steht in `mainPlugins`, baut seine
 * Dienste selbst (`provides`), meldet den Bereich `interactions` an und gibt dem Kern die Vorbereitung eines Laufs
 * für `minimap-interactions` und die Frage nach seinen Gästen (`contributes`). Abgeschaltet bekommt kein Lauf den
 * Server, und die gespeicherten Fragen bleiben unberührt.
 */
import { describe, expect, it, vi } from 'vitest'
import { mainPlugins } from '@src/main/ipc/plugins'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { mainPluginStarter } from '@src/main/ipc/plugins/define'
import { interactionsMain } from '@src/main/ipc/plugins/interactions'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { APP_FILES } from '@src/main/ports/app-data'
import { absolutePath as at } from '@src/shared/brands'
import { contractOf } from '@src/shared/plugins/registry'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeLocalToolHost } from '@tests/fakes/local-tool-host'
import { sid } from '@tests/fakes/session-id'
import { routeHarness } from '@tests/support/route-harness'

const run = { cwd: at('/projekt'), sessionId: sid('11111111-1111-4111-8111-111111111111'), runId: 'r1' }

/** Eine gespeicherte Frage, wie sie der Speicher schrieb; die Erweiterung liest sie nur. */
const stored = { version: 1, environments: { '/projekt': { kept: 'unberührt' } } }

/** Die Umgebung `/projekt` ist offen und für den MCP-Server eingeschaltet; mit `tool` kann der Build ihn starten. */
function parts({ tool = true } = {}) {
  const { appData, files } = memoryAppData({
    [APP_FILES.interactionSettings]: { '/projekt': { enabled: true } },
    [APP_FILES.interactions]: stored
  })
  const host = fakeLocalToolHost()
  const given = {
    ports: {
      interactionStore: vi.fn(() => ({}) as never),
      canonicalPath: async (path: string) => path,
      ...(tool && { interactionsTool: () => host })
    },
    platform: { id: 'linux' },
    appData,
    appFiles: { file: (name: string) => `/profil/${name}` },
    log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
    registry: {
      environmentPages: () => [{ environment: { path: at('/projekt') } }],
      pages: () => [],
      environmentOf: () => undefined
    },
    opener: { recentEnvironments: () => [] },
    worktrees: { rootsOf: () => [] },
    scopes: createConnectionScopes(() => {})
  } as unknown as Parameters<typeof interactionsMain.routes>[1]
  return { given, files, host }
}

function start(options?: { tool?: boolean }) {
  const { given, files, host } = parts(options)
  const contributions = createPluginContributions({ error: vi.fn() })
  let scope: { dispose(): void } | undefined
  const route = routeHarness((router) => {
    const starter = mainPluginStarter([interactionsMain], router, given, { error: vi.fn() }, { contributions })
    const started = starter.start('interactions')
    scope = started?.ok ? started.scope : undefined
  })
  return { contributions, route, scope: scope!, files, host }
}

describe('Haupt-Teil der Interaktionsseiten', () => {
  it('steht in der Liste der Haupt-Teile', () => {
    expect(mainPlugins.map(({ plugin }) => plugin.id)).toContain('interactions')
  })

  it('meldet jeden Kanal des Bereichs `interactions` genau einmal an', () => {
    const { route } = start()
    const channels = Object.values(contractOf([interactionsMain.plugin])).flatMap((area) =>
      Object.values(area as Record<string, { kind: string; channel: string }>)
        .filter(({ kind }) => kind === 'request' || kind === 'message')
        .map(({ channel }) => channel)
    )
    expect(channels.length).toBeGreaterThan(0)
    for (const channel of channels) expect(route.registered.get(channel)).toBe(1)
  })

  it('bereitet eingeschaltet einen Lauf der aktivierten Umgebung für den MCP-Server vor', async () => {
    const { contributions } = start()
    const prepared = await contributions.interactionLaunch(run)
    expect(prepared?.configPath).toBeTruthy()
    await prepared?.release()
  })

  it('ohne MCP-Prozess im Build bietet sie keine Vorbereitung, nur ihre Gäste', async () => {
    const { contributions } = start({ tool: false })
    expect(await contributions.interactionLaunch(run)).toBeUndefined()
    expect(contributions.isGuest({ pageId: 1 })).toBe(false)
  })

  it('abgeschaltet bekommt kein Lauf den Server, und die gespeicherten Fragen bleiben unberührt', async () => {
    const { contributions, scope, files } = start()
    scope.dispose()
    expect(await contributions.interactionLaunch(run)).toBeUndefined()
    expect(contributions.isGuest({ pageId: 1 })).toBe(false)
    expect(files.get(APP_FILES.interactions)).toEqual(stored)
  })
})
