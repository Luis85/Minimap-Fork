/**
 * Das Register der Handler (agenten-zugriff/14): je Operation des Katalogs (`AGENT_OPERATIONS`) genau ein Handler.
 * Fehlt einer, scheitert das Übersetzen (`OperationHandlers`), wie bei `router.area`. Der Handler bekommt den
 * Aufrufer und die geprüfte Eingabe und läuft erst nach dem Zugriff (`./gate.ts`).
 *
 * Noch leer: `view.windows` und `view.show` kommen mit agenten-zugriff/08 und bekommen ihre Ports des Kerns dann als
 * Teile dieser Fabrik.
 */
import type { AgentOperations } from '../../shared/agent-api/catalog'
import type { OperationHandlers } from './gate'

export function agentApiHandlers(): OperationHandlers<AgentOperations> {
  return {}
}
