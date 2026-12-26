import { preflightHandlers } from './sessions/preflight'
import { turnHandlers } from './sessions/turns'
import { sessionCommands } from './sessions/commands'
/**
 * Das Register der Handler (agenten-zugriff/14): je Operation des Kerns (`KERNEL_OPERATIONS`) genau ein Handler.
 * Fehlt einer, scheitert das Übersetzen (`OperationHandlers`), wie bei `router.area`. Der Handler bekommt den
 * Aufrufer und die geprüfte Eingabe und läuft erst nach dem Zugriff (`./gate.ts`). Die Ports des Kerns kommen als
 * Teile dieser Fabrik herein.
 */
import { sessionHandlers, type SessionReaders } from './sessions/handlers'
import type { KernelOperations } from '../../shared/agent-api/kernel-operations'
import { accessHandlers, type AccessHandlerParts } from './access/handlers'
import { autopilotHandlers, type AutopilotHandlerParts } from './autopilots/handlers'
import { boardHandlers, type BoardHandlerParts } from './board/handlers'
import { catalogHandlers, type CatalogHandlerParts } from './catalog/handlers'
import { coreHandlers, type CoreHandlerParts } from './core/handlers'
import { ecsDecisionHandlers } from './ecs/decision-handlers'
import { ecsHandlers, type EcsHandlerParts } from './ecs/handlers'
import type { OperationHandlers } from './gate'
import { showHandlers, type ShowHandlerParts } from './show/handlers'
import { viewHandlers, type ViewHandlerParts } from './view/handlers'

/**
 * Was die Handler aus dem Kern brauchen: Anwendungsfall 1 den Stand der Ansicht je Fenster (agenten-zugriff/08),
 * Anwendungsfall 2 dazu den Weg zu einem Fenster, die Dateien und die Namen der Aufrufer (agenten-zugriff/10), das ECS
 * das Produktmodell der Umgebung (studio-ecs/33), die Autopiloten den Dienst der Vorschläge (workflows/78),
 * `core.status` Fassung, Fenster und die Einträge der Zugriffe (agenten-zugriff/34), `catalog.*` die Auskunft des Tors, was ein Aufrufer sieht (agenten-zugriff/39),
 * `board.*` die Dienste seiner Umgebung (agenten-zugriff/54), `access.journal` das Journal der Erteilungen (agenten-zugriff/45).
 */
export type AgentApiHandlerParts = ViewHandlerParts &
  ShowHandlerParts &
  EcsHandlerParts &
  CoreHandlerParts &
  CatalogHandlerParts &
  BoardHandlerParts &
  AccessHandlerParts & { sessionReaders?: SessionReaders | undefined; autopilots: AutopilotHandlerParts }

export function agentApiHandlers(parts: AgentApiHandlerParts): OperationHandlers<KernelOperations> {
  return {
    ...sessionHandlers(parts.sessionReaders),
    ...sessionCommands(parts.sessionReaders),
    ...turnHandlers(parts.sessionReaders),
    ...preflightHandlers(parts.sessionReaders),
    ...viewHandlers(parts),
    ...showHandlers(parts),
    ...ecsHandlers(parts),
    ...ecsDecisionHandlers,
    ...autopilotHandlers(parts.autopilots),
    ...coreHandlers(parts),
    ...catalogHandlers(parts),
    ...boardHandlers(parts),
    ...accessHandlers(parts)
  }
}
