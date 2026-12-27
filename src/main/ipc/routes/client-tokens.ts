/**
 * Anfragen der benannten Client-Tokens (agenten-zugriff/15, Q3): jede gilt nur für die Umgebung des rufenden Fensters.
 * Ohne Umgebung (Startseite) ist die Liste leer, und Anlegen oder Widerrufen geht nicht. Beides sind Operationen, die nur
 * der Mensch auslöst (agenten-zugriff/44): Die Route fragt das Tor und gibt den Klartext eines neuen Tokens an das
 * Fenster weiter; hier wird er weder protokolliert noch gehalten.
 */
import {
  clientTokensCreate,
  clientTokensRevoke,
  type ClientTokenRow
} from '../../../shared/agent-api/operations/decide-who-has-access'
import {
  clientTokens as contract,
  CREATE_CLIENT_TOKEN_REASONS,
  REVOKE_CLIENT_TOKEN_REASONS
} from '../../../shared/contract/client-tokens'
import { operationRequest } from '../../../shared/contract/operation-request'
import { pathPlatformFor } from '../../../shared/path-containment'
import { clientTokenRowsIn, type ManagedClientTokens } from '../../agent-api'
import type { HostPlatform } from '../../ports/host-platform'
import type { AppRouter } from '../sender'
import { askGate, reasonFrom, type AgentOperationParts } from './agent-operations'

type ClientTokenRouteParts = Pick<ManagedClientTokens, 'list' | 'unreadable'>

/** Was `RouteDependencies` dafür bekommt. */
export interface ClientTokensDependencies {
  /** Die Client-Tokens fremder Clients (agenten-zugriff/15); ohne sie ist die Liste leer. */
  clientTokens?: ClientTokenRouteParts | undefined
}

export function routeClientTokens(
  router: AppRouter,
  parts: ClientTokenRouteParts | undefined,
  operations: AgentOperationParts,
  platformId: HostPlatform['id']
) {
  const platform = pathPlatformFor(platformId)
  const askCreate = askGate(operations, operationRequest(clientTokensCreate))
  const askRevoke = askGate(operations, operationRequest(clientTokensRevoke))
  return router.area(contract, {
    list: (_input, sender): ClientTokenRow[] | { reason: 'not-loaded' } => {
      if (parts?.unreadable()) return { reason: 'not-loaded' }
      const environment = operations.registry.environmentOf(sender)?.path
      return environment ? clientTokenRowsIn(parts?.list() ?? [], environment, platform) : []
    },
    create: async (input, sender) => {
      const answer = await askCreate(input, sender)
      if (!('reason' in answer)) return answer.value
      return { reason: reasonFrom(CREATE_CLIENT_TOKEN_REASONS, answer.reason) ?? ('write-failed' as const) }
    },
    revoke: async (input, sender) => {
      const answer = await askRevoke(input, sender)
      if (!('reason' in answer)) return { ok: true as const }
      return { reason: reasonFrom(REVOKE_CLIENT_TOKEN_REASONS, answer.reason) ?? ('write-failed' as const) }
    }
  })
}
