/**
 * Der Assistent der Workflows für ein Fenster (workflow-board/83): Erst stimmt der Nutzer dem Lauf zu, dann fragt die
 * Route `workflows.ask-assistant` am Tor. Die Operation selbst fragt niemanden (E123).
 */
import { workflowsAskAssistant } from '../../../shared/agent-api/operations/ask-the-workflow-assistant'
import { workflowAssistant } from '../../../shared/contract/workflow-assistant'
import { messages } from '../../../shared/i18n/current'
import { assistantRefusal } from '../../workflows'
import type { AppRouter } from '../sender'
import type { AgentOperationParts } from './agent-operations'
import type { Assistants } from './assistants'
import { askOperation } from './gate-answers'
import { environmentPathIn } from './window'

/** Der Dienst `assistants` des Kerns (erweiterungen/31), geteilt mit den Assistenten des Studios, und das Tor. */
type Parts = Pick<Assistants, 'provider' | 'lease' | 'promptText' | 'registry' | 'scopeOf' | 'dialog'> & {
  operations: AgentOperationParts
}

const denied = { reason: 'denied' } as const

export function routeWorkflowAssistant(router: AppRouter, parts: Parts) {
  const path = environmentPathIn(parts.registry)
  const askAssistant = askOperation(parts.operations, workflowsAskAssistant)
  return router.area(workflowAssistant, {
    async ask(input, page) {
      const scope = parts.scopeOf(page)
      const root = path(page)
      const refused = assistantRefusal(parts, input)
      if (refused) return refused
      const labels = messages().workflows.canvas.assistant
      const decision = await parts.dialog.message(page, {
        kind: 'question',
        message: labels.approve,
        detail: [labels.disclosure, root, input.instructions].join('\n\n'),
        buttons: [labels.cancel, labels.allow],
        defaultId: 0,
        cancelId: 0
      })
      // Zugestimmt hat er für diesen Ordner; zeigt das Fenster inzwischen einen anderen, gilt es nicht.
      if (decision !== 1 || !scope.alive || parts.registry.environmentOf(page)?.path !== root) return denied
      return askAssistant(input, page)
    }
  })
}
