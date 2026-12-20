/**
 * Die ganze Agenten-API im Zusammenbau (agenten-zugriff/08): das Register der Zugriffe (Ticket 17,
 * `access-parts.ts`), die Client-Tokens fremder Clients (Ticket 15), die Erkennung der Aufrufer aus Tokens je Session
 * und Client-Tokens, und das Tor mit dem Server `minimap` (Ticket 14, `agent-api-parts.ts`).
 *
 * Ein widerrufenes Client-Token beendet jede Freigabe seines Clients (`access.endAllOf`). Endet das Token einer
 * Session, endet keine Freigabe: Das Token gilt nicht mehr (`no-caller`), und alle Sessions teilen bisher denselben
 * Agenten (`SESSION_AGENT_ID`), sein Ende beendete sonst die Freigaben aller.
 *
 * Heraus gehen das Tor (für die lokale Tür der CLI, Ticket 16) und die Client-Tokens (für ihre Route, Ticket 15b).
 */
import type { AccessHolder } from '../../shared/agent-api/caller'
import {
  createCallerOf,
  createClientTokens,
  holderId,
  type AgentApiGate,
  type ClientTokens,
  type SessionTokens
} from '../agent-api'
import type { McpEndpoint } from '../mcp-endpoint'
import type { ClientTokenFile } from '../ports/client-tokens'
import type { Logger } from '../ports/logger'
import { composeAccess } from './access-parts'
import { composeAgentApi } from './agent-api-parts'

type AccessSources = Omit<Parameters<typeof composeAccess>[0], 'nameOf'>

interface AgentApiSources {
  endpoint: Pick<McpEndpoint, 'mount'>
  sessionTokens: Pick<SessionTokens, 'recognize'>
  clientTokenFile: ClientTokenFile
  views: Parameters<typeof composeAgentApi>[0]['views']
  log: Pick<Logger, 'error'>
}

/** Der Name eines Halters im Fenster des Zugriffs: bei Clients der Name ihres Client-Tokens, sonst die Kennung. */
export function holderName(clients: Pick<ClientTokens, 'list'>) {
  return (holder: AccessHolder): string =>
    (holder.kind === 'client' && clients.list().find(({ clientId }) => clientId === holder.clientId)?.name) ||
    holderId(holder)
}

export function composeAgentApiWiring(
  sources: AccessSources,
  api: AgentApiSources
): ReturnType<typeof composeAccess> & { gate: AgentApiGate; clientTokens: ClientTokens } {
  // `access` steht erst nach dem Register; widerrufen wird ein Token frühestens aus der Oberfläche.
  const clientTokens = createClientTokens({
    file: api.clientTokenFile,
    endAllOf: (holder) => composed.access.endAllOf(holder),
    now: () => Date.now()
  })
  const composed = composeAccess({ ...sources, nameOf: holderName(clientTokens) })
  void clientTokens.load().then((loaded) => {
    if ('reason' in loaded) api.log.error('agent-api.client-tokens', loaded.reason)
  })
  const callerOf = createCallerOf({ sessions: api.sessionTokens, clients: clientTokens })
  const { gate } = sources.own(
    composeAgentApi({
      endpoint: api.endpoint,
      settings: sources.settings,
      access: composed.access,
      callerOf,
      views: api.views
    })
  )
  return { ...composed, gate, clientTokens }
}
