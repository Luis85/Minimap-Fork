/**
 * Port „Den Assistenten der Workflows fragen“ (workflow-board/83): ein Lauf zum Modell, der nur liest, ohne Fenster und
 * ohne Rückfrage. Umgesetzt in `src/main/workflows/assistant/service.ts`; den Dienst gibt es über `EnvironmentServices`
 * unter `workflowAssistant`. Ob der Nutzer zustimmt, fragt das Fenster davor.
 */
import type { AssistantRequest, AssistantResult } from '../../shared/contract/workflow-assistant'

export interface WorkflowAssistant {
  /** Der Lauf endet, sobald `signal` abbricht. */
  ask(request: AssistantRequest, signal: AbortSignal): Promise<AssistantResult>
}
