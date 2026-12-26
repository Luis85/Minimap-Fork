/**
 * Anfragen des Zugriffs der Agenten-API (agenten-zugriff/17): jede gilt nur für die Umgebung des rufenden
 * Fensters. Ohne Umgebung (Startseite) ist die Liste leer und ändert nichts. Die Teile erst beim Aufruf gefragt.
 */
import { agentAccess } from '../../../shared/contract/agent-access'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import type { GrantingRegister, PreGrantedAccess, Stored, WindowAccessService } from '../../agent-api'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

export interface AgentAccessRouteParts {
  register: Pick<GrantingRegister, 'decline' | 'revoke' | 'revokeAllIn' | 'preGrant'>
  window: WindowAccessService
  /** Setzt die ganze Einstellung `agentApiAccess`, für den allgemeinen Kanal der Einstellungen (`settings.set`). */
  store(access: PreGrantedAccess): Stored
}

/** Was `RouteDependencies` dafür bekommt. */
export interface AgentAccessDependencies {
  /** Der Zugriff der Agenten-API im Fenster (agenten-zugriff/17). */
  agentAccess: AgentAccessRouteParts
}

export function routeAgentAccess(
  router: AppRouter,
  parts: AgentAccessRouteParts,
  registry: Pick<WindowRegistry, 'environmentOf'>
) {
  const environmentOf = (sender: Parameters<WindowRegistry['environmentOf']>[0]) => registry.environmentOf(sender)?.path
  return router.area(agentAccess, {
    list: (_input, sender) => {
      const environment = environmentOf(sender)
      return environment ? parts.window.list(environment) : { grants: [], requests: [] }
    },
    grant: (input, sender) => {
      const environment = environmentOf(sender)
      return environment ? parts.window.grant(environment, input) : { reason: 'no-environment' as const }
    },
    decline: ({ holder }, sender) => {
      const environment = environmentOf(sender)
      if (environment) parts.register.decline(holder, environment, 'window-card')
    },
    revoke: ({ holder }, sender) => {
      const environment = environmentOf(sender)
      if (environment) parts.register.revoke(holder, environment, 'window-list')
    },
    revokeAll: (_input, sender) => {
      const environment = environmentOf(sender)
      if (environment) parts.register.revokeAllIn(environment, 'window-list')
    },
    preGrants: async (_input, sender) => {
      const environment = environmentOf(sender)
      return environment ? parts.window.preGrants(environment) : []
    },
    setPreGrant: ({ holder, level }, sender) => {
      const environment = environmentOf(sender)
      const written = environment && parts.register.preGrant(holder, environment, level, 'settings')
      if (!written || !('reason' in written)) return { ok: true as const }
      if (written.reason === 'unknown-client') return { reason: written.reason }
      const words = messages().agentAccess
      throw new Failed('not-recorded', written.reason === 'not-saved' ? words.notSaved : words.notRecorded)
    }
  })
}
