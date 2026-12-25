/**
 * Das Register der Handler (agenten-zugriff/14): je Operation des Katalogs (`AGENT_OPERATIONS`) genau ein Handler.
 * Fehlt einer, scheitert das Übersetzen (`OperationHandlers`), wie bei `router.area`. Der Handler bekommt den
 * Aufrufer und die geprüfte Eingabe und läuft erst nach dem Zugriff (`./gate.ts`). Die Ports des Kerns kommen als
 * Teile dieser Fabrik herein.
 */
import type { AgentOperations } from '../../shared/agent-api/catalog'
import { autopilotHandlers, type AutopilotHandlerParts } from './autopilots/handlers'
import type { OperationHandlers } from './gate'
import { viewHandlers, type ViewHandlerParts } from './view/handlers'

/**
 * Was die Handler aus dem Kern brauchen: Anwendungsfall 1 den Stand der Ansicht je Fenster (agenten-zugriff/08), die
 * Autopiloten den Dienst der Vorschläge (workflows/78).
 */
export interface AgentApiHandlerParts extends ViewHandlerParts {
  autopilots: AutopilotHandlerParts
}

export function agentApiHandlers(parts: AgentApiHandlerParts): OperationHandlers<AgentOperations> {
  return { ...viewHandlers(parts), ...autopilotHandlers(parts.autopilots) }
}
