/**
 * Der Haupt-Teil der Interaktionsseiten hinter dem Schalter der Liste, mit echtem Speicher der Fragen über App-Daten im
 * Speicher, echten Routen und echtem Behälter der Beiträge; dazu ein Lauf, der über die Operationen der Agenten-API fragt.
 */
import { vi } from 'vitest'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { createContributedOperations, createSessionTokens, sessionVariables } from '@src/main/agent-api'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { interactionsMain } from '@src/main/ipc/plugins/interactions'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSettings } from '@src/main/settings'
import { AGENT_TOKEN_VARIABLE } from '@src/shared/agent-api/caller-tokens'
import { absolutePath as at } from '@src/shared/brands'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { interactionProfileOf } from '@tests/fakes/interaction-profile'
import { livingSessions } from '@tests/fakes/living-sessions'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { routeHarness } from '@tests/support/route-harness'

export const SESSION = sid('11111111-1111-4111-8111-111111111111')

/** Eine Auswahlfrage als Custom-Seite. */
export const question = {
  requestKey: 'k1',
  content: {
    type: 'custom',
    package: 'fragen',
    question: {
      id: 'q',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' }
      ]
    }
  }
}

/**
 * Die Umgebung `/projekt` ist offen und eingeschaltet; der Speicher der Fragen ist der echte über App-Daten im
 * Speicher. Der Schalter der Liste wie im Zusammenbau.
 */
export function setUp({ enabled = true, extra = {} as Record<string, unknown>, core = {} as object } = {}) {
  const { appData, files } = memoryAppData({ [APP_FILES.interactionSettings]: { '/projekt': { enabled } } })
  const tokens = createSessionTokens()
  const operations = createContributedOperations()
  const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
  const parts = {
    ports: extra,
    platform: { id: 'linux' },
    interactionProfile: interactionProfileOf(appData, log, 'posix'),
    // Die Teamvorlagen (Ticket 23) liest der Katalog aus dem Projekt; hier gibt es keine.
    files: memoryFiles({}),
    appFiles: { file: (name: string) => `/profil/${name}` },
    log,
    registry: {
      environmentPages: () => [{ environment: { path: at('/projekt') } }],
      pages: () => [],
      environmentOf: () => ({ path: at('/projekt') })
    },
    agentRuns: tokens.runs,
    nativeSessions: livingSessions,
    ...core,
    scopes: createConnectionScopes(() => {})
  } as unknown as Parameters<typeof interactionsMain.routes>[1]['core']
  const contributions = createPluginContributions({ error: vi.fn() })
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  // Die globale Vorgabe `interactionsDefault` (Ticket 10) liest der Teil aus den Einstellungen; den Behälter wie im
  // Zusammenbau (`RouteDependencies.contributions`).
  Object.assign(parts, { settings, contributions })
  const route = routeHarness((router) =>
    switchMainPlugins([interactionsMain], router, parts, log, { settings, contributions, operations })
  )
  return { contributions, route, settings, files, tokens, operations }
}

/** Ein Lauf der Session, der die Agenten-API schon fragte, und sein Weg zu den Operationen der Erweiterung. */
export function connectedRun({ tokens, operations }: ReturnType<typeof setUp>, asked: object = question) {
  const issued = sessionVariables(tokens, () => at('/projekt'))({
    ...{ cwd: '/projekt', sessionId: SESSION, provider: 'claude' }
  })!
  const { hold: _hold, ...bound } = tokens.recognize(issued.variables[AGENT_TOKEN_VARIABLE]!)!
  const caller = { kind: 'minimap-agent' as const, ...bound }
  const call = async (id: string, input: object) => {
    const handler = operations.handlerFor(id, at('/projekt'))
    if (!handler || !('run' in handler)) return { reason: 'extension-off' }
    const reply = await handler.run({ caller, input, signal: new AbortController().signal } as never)
    return reply as { ok: true; value: Record<string, unknown> } | { reason: string }
  }
  return { call, ask: () => call('interactions.create', asked), end: issued.end }
}

/** Die ID der Frage aus der Antwort auf `interactions.create`. */
export const idOf = (created: Awaited<ReturnType<ReturnType<typeof connectedRun>['ask']>>) => {
  if (!('value' in created)) throw new Error(JSON.stringify(created))
  return String(created.value['interactionId'])
}
