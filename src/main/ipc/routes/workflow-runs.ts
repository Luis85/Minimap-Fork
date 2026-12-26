/**
 * Die Workflow-Läufe für ein Fenster: Was es liest, was der Mensch an Rechten entscheidet und was er startet, fragt
 * es am Tor (`workflow-run-look-ups.ts`, `workflow-run-rights.ts`, `workflow-run-starts.ts`, workflow-board/88 bis 90). Das
 * Steuern geht an den Dienst seiner Umgebung (`ports/workflow-runs.ts`, workflow-board/77), mit dem Besitzer als Aufrufer. Kein Fenster geht mit (workflow-board/78).
 */
import { workflowRuns } from '../../../shared/contract/workflow-runs'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import type { AppRouter } from '../sender'
import { windowServices, type AgentOperationParts, type WindowServiceParts } from './agent-operations'
import { workflowRunLookUpRoutes } from './workflow-run-look-ups'
import { workflowRunRightsRoutes } from './workflow-run-rights'
import { workflowRunStartRoutes } from './workflow-run-starts'

export function routeWorkflowRuns(
  router: AppRouter,
  parts: WindowServiceParts,
  operations: AgentOperationParts
): Disposable {
  const servicesOf = windowServices(parts)
  const reading = workflowRunLookUpRoutes(operations)
  const rights = workflowRunRightsRoutes(operations)
  const starts = workflowRunStartRoutes(operations)
  const noEnvironment = () => new Failed('gone', messages().failures.common.noEnvironment)
  /** Ohne Umgebung scheitert auch eine Frage am Tor wie jede andere. */
  const inEnvironment =
    <Input, Answer>(read: (input: Input, sender: WindowConnection) => Promise<Answer>) =>
    async (input: Input, sender: WindowConnection): Promise<Answer> => {
      if (!parts.registry.environmentOf(sender)) throw noEnvironment()
      return read(input, sender)
    }

  /** Fragt den Dienst der Umgebung, die das Fenster zeigt; ohne Umgebung scheitert die Anfrage wie jede andere. */
  async function ask<Answer>(sender: WindowConnection, run: (runs: WorkflowRuns) => Answer | Promise<Answer>) {
    const opened = servicesOf(sender)
    const answer =
      'reason' in opened ? opened : await opened.use('workflowRuns', async (runs) => ({ value: await run(runs) }))
    if ('value' in answer) return answer.value
    throw noEnvironment()
  }

  return router.area(workflowRuns, {
    basis: inEnvironment(reading.basis),
    repeat: inEnvironment(starts.repeat),
    triggers: inEnvironment(reading.triggers),
    activate: inEnvironment(rights.activate),
    deactivate: inEnvironment(starts.deactivate),
    catchUp: inEnvironment(starts.catchUp),
    list: inEnvironment(reading.list),
    agents: inEnvironment(reading.agents),
    preview: inEnvironment(reading.preview),
    testService: inEnvironment(starts.testService),
    start: inEnvironment(starts.start),
    control: (input, sender) => ask(sender, (runs) => runs.control(input)),
    grant: inEnvironment(rights.grant),
    revoke: inEnvironment(rights.revoke),
    saveSecret: inEnvironment(rights.saveSecret)
  })
}
