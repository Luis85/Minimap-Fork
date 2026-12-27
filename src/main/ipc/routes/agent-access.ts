/**
 * Anfragen des Zugriffs der Agenten-API (agenten-zugriff/17): jede gilt nur für die Umgebung des rufenden
 * Fensters. Ohne Umgebung (Startseite) ist die Liste leer und ändert nichts. Die Teile erst beim Aufruf gefragt.
 *
 * „Erteilen“ und „Vorab erteilt“ geben Rechte: Das sind Operationen, die nur der Mensch auslöst, und die Route fragt dafür
 * das Tor (agenten-zugriff/44). Ablehnen und Beenden nehmen nur etwas und gehen direkt an das Register.
 */
import { GRANT_REASONS } from '../../../shared/agent-api/access-overview'
import { accessGrant, accessPreGrant } from '../../../shared/agent-api/operations/decide-who-has-access'
import { agentAccess } from '../../../shared/contract/agent-access'
import { operationRequest } from '../../../shared/contract/operation-request'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import type { GrantingRegister, WindowAccessService } from '../../agent-api'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import { askGate, reasonFrom, type AgentOperationParts } from './agent-operations'

export interface AgentAccessRouteParts {
  /** Nur was nimmt; was gibt, geht durch das Tor. */
  register: Pick<GrantingRegister, 'decline' | 'revoke' | 'revokeAllIn'>
  window: Pick<WindowAccessService, 'list' | 'preGrants'>
}

/** Was `RouteDependencies` dafür bekommt. */
export interface AgentAccessDependencies {
  /** Der Zugriff der Agenten-API im Fenster (agenten-zugriff/17). */
  agentAccess: AgentAccessRouteParts
}

/** Ein Grund, den kein Satz der Karte kennt, etwa `operation-failed`: Die Anfrage scheitert mit seinem Wort. */
const notDone = (reason: keyof ReturnType<typeof messages>['agentReasons'] | 'no-environment'): Failed =>
  new Failed('unexpected', reason === 'no-environment' ? reason : messages().agentReasons[reason])

export function routeAgentAccess(router: AppRouter, parts: AgentAccessRouteParts, operations: AgentOperationParts) {
  const environmentOf = (sender: Parameters<WindowRegistry['environmentOf']>[0]) =>
    operations.registry.environmentOf(sender)?.path
  const askGrant = askGate(operations, operationRequest(accessGrant))
  const askPreGrant = askGate(operations, operationRequest(accessPreGrant))
  return router.area(agentAccess, {
    previewActivation: askGate(operations, agentAccess.previewActivation),
    activateAgent: askGate(operations, agentAccess.activateAgent),
    revokeActivation: askGate(operations, agentAccess.revokeActivation),
    list: (_input, sender) => {
      const environment = environmentOf(sender)
      return environment ? parts.window.list(environment) : { grants: [], requests: [] }
    },
    grant: async (input, sender) => {
      const answer = await askGrant(input, sender)
      if (!('reason' in answer)) return { ok: true as const }
      const reason = reasonFrom(GRANT_REASONS, answer.reason)
      if (!reason) throw notDone(answer.reason)
      return { reason }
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
    setPreGrant: async (input, sender) => {
      const answer = await askPreGrant(input, sender)
      if (!('reason' in answer) || answer.reason === 'no-environment') return
      const words = messages().agentAccess
      if (answer.reason === 'not-saved') throw new Failed('not-recorded', words.notSaved)
      if (answer.reason === 'not-recorded') throw new Failed('not-recorded', words.notRecorded)
      throw notDone(answer.reason)
    }
  })
}
