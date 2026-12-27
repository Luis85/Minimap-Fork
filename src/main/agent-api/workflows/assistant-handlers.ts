/** Der Handler von „Den Assistenten der Workflows fragen“ (workflow-board/83) über den Dienst `workflowAssistant`. */
import type { workflowsAskAssistant } from '../../../shared/agent-api/operations/ask-the-workflow-assistant'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface WorkflowAssistantHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'workflowAssistant'>>
}

export function workflowAssistantHandlers({ services }: WorkflowAssistantHandlerParts) {
  const ask: OperationHandler<typeof workflowsAskAssistant> = {
    scope: callerScope,
    run: ({ caller, scope: { environment }, input, signal }) =>
      services.use('workflowAssistant', { caller, environment }, async (assistant) => {
        const answer = await assistant.ask(input, signal)
        return 'reason' in answer ? answer : { ok: true, value: answer }
      })
  }
  return { 'workflows.ask-assistant': ask } as const
}
