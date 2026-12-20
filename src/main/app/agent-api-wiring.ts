/**
 * Die ganze Agenten-API im Zusammenbau (agenten-zugriff/08): das Register der Zugriffe (Ticket 17,
 * `access-parts.ts`), die Client-Tokens fremder Clients (Ticket 15), die Erkennung der Aufrufer aus Tokens je Session
 * und Client-Tokens, und das Tor mit dem Server `minimap` (Ticket 14, `agent-api-parts.ts`).
 *
 * Ein widerrufenes Client-Token beendet jede Freigabe seines Clients (`access.endAllOf`). Endet das Token einer
 * Session, endet keine Freigabe: Das Token gilt nicht mehr (`no-caller`), und alle Sessions teilen bisher denselben
 * Agenten (`SESSION_AGENT_ID`), sein Ende beendete sonst die Freigaben aller.
 *
 * Heraus gehen das Tor (für die lokale Tür der CLI, Ticket 16) und die Client-Tokens (für ihre Route, Ticket 15b, und den
 * E2E-Einstieg).
 */
import {
  createCallerOf,
  createClientTokens,
  holderId,
  holderNameOf,
  type AgentApiGate,
  type ClientTokens,
  type SessionTokens
} from '../agent-api'
import type { McpEndpoint } from '../mcp-endpoint'
import type { ClientTokenFile } from '../ports/client-tokens'
import type { Logger } from '../ports/logger'
import { pathPlatformFor, sameFolder } from '../../shared/path-containment'
import { composeAccess } from './access-parts'
import { composeAgentApi } from './agent-api-parts'

type AccessSources = Omit<Parameters<typeof composeAccess>[0], 'nameOf' | 'clientsIn'>

interface AgentApiSources {
  endpoint: Pick<McpEndpoint, 'mount'>
  sessionTokens: Pick<SessionTokens, 'recognize'>
  clientTokenFile: ClientTokenFile
  views: Parameters<typeof composeAgentApi>[0]['views']
  log: Pick<Logger, 'error'>
}

/**
 * Die Client-Tokens, wie Route und Treiber sie bedienen: Nach Anlegen und Widerruf bekommen die Fenster den neuen
 * Stand (Zeilen „Vorab erteilt“); ein Widerruf nimmt dazu die Vorab-Freigaben des Clients aus der Einstellung.
 */
function announced(clients: ClientTokens, access: ReturnType<typeof composeAccess>): ClientTokens {
  return {
    ...clients,
    async create(name, environment) {
      const created = await clients.create(name, environment)
      access.refresh()
      return created
    },
    async revoke(clientId) {
      const revoked = await clients.revoke(clientId)
      access.forgetClient(clientId)
      access.refresh()
      return revoked
    }
  }
}

export function composeAgentApiWiring(
  sources: AccessSources,
  api: AgentApiSources
): ReturnType<typeof composeAccess> & { gate: AgentApiGate; clientTokens: ClientTokens } {
  // `access` steht erst nach dem Register; widerrufen wird ein Token frühestens aus der Oberfläche.
  const clients = createClientTokens({
    file: api.clientTokenFile,
    endAllOf: (holder) => composed.access.endAllOf(holder),
    now: () => Date.now()
  })
  const platform = pathPlatformFor(sources.platform)
  const composed = composeAccess({
    ...sources,
    nameOf: holderNameOf(() => clients.list(), holderId),
    clientsIn: (environment) =>
      clients
        .list()
        .filter((entry) => sameFolder(entry.environment, environment, platform))
        .map(({ clientId }) => clientId)
  })
  void clients.load().then((loaded) => {
    if ('reason' in loaded) api.log.error('agent-api.client-tokens', loaded.reason)
  })
  const callerOf = createCallerOf({ sessions: api.sessionTokens, clients })
  const { gate } = sources.own(
    composeAgentApi({
      endpoint: api.endpoint,
      settings: sources.settings,
      access: composed.access,
      callerOf,
      views: api.views
    })
  )
  return { ...composed, gate, clientTokens: announced(clients, composed) }
}
