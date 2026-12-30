/**
 * Die Workflow-Läufe für ein Fenster: Jeder Eintrag fragt seine Operation am Tor (workflow-board/88 bis 91), lesend in
 * `workflow-run-look-ups.ts`, die Rechte in `workflow-run-rights.ts`, Starts in `workflow-run-starts.ts`, das Steuern in
 * `workflow-run-steering.ts`. Kein Fenster geht mit (workflow-board/78).
 */
import { workflowRuns } from '../../../shared/contract/workflow-runs'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import type { AgentOperationParts } from './agent-operations'
import { workflowRunLookUpRoutes } from './workflow-run-look-ups'
import { workflowRunRightsRoutes } from './workflow-run-rights'
import { workflowRunStartRoutes } from './workflow-run-starts'
import { steerWorkflowRun } from './workflow-run-steering'

export function routeWorkflowRuns(router: AppRouter, operations: AgentOperationParts): Disposable {
  const reading = workflowRunLookUpRoutes(operations)
  const rights = workflowRunRightsRoutes(operations)
  const starts = workflowRunStartRoutes(operations)
  /** Ohne Umgebung scheitert auch eine Frage am Tor wie jede andere. */
  const inEnvironment =
    <Input, Answer>(read: (input: Input, sender: WindowConnection) => Promise<Answer>) =>
    async (input: Input, sender: WindowConnection): Promise<Answer> => {
      if (!operations.registry.environmentOf(sender)) throw new Failed('gone', messages().failures.common.noEnvironment)
      return read(input, sender)
    }

  return router.area(workflowRuns, {
    basis: inEnvironment(reading.basis),
    repeat: inEnvironment(starts.repeat),
    triggers: inEnvironment(reading.triggers),
    activate: inEnvironment(rights.activate),
    deactivate: inEnvironment(starts.deactivate),
    catchUp: inEnvironment(starts.catchUp),
    list: inEnvironment(reading.list),
    older: inEnvironment(reading.older),
    one: inEnvironment(reading.one),
    agents: inEnvironment(reading.agents),
    preview: inEnvironment(reading.preview),
    testService: inEnvironment(starts.testService),
    start: inEnvironment(starts.start),
    control: inEnvironment(steerWorkflowRun(operations)),
    grant: inEnvironment(rights.grant),
    requests: inEnvironment(rights.requests),
    decide: inEnvironment(rights.decide),
    revoke: inEnvironment(rights.revoke),
    saveSecret: inEnvironment(rights.saveSecret)
  })
}
