/**
 * Was ein Fenster startet, wiederholt, probt und pausiert (workflow-board/90): je Eintrag die Operation aus
 * `start-a-workflow.ts` am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import {
  workflowsCatchUp,
  workflowsDeactivate,
  workflowsRepeat,
  workflowsStart,
  workflowsTestService
} from '../../../shared/agent-api/operations/start-a-workflow'
import type { RunStart, ServiceTest } from '../../../shared/contract/workflow-runs'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askAboutRuns, askWhetherDone } from './workflow-run-answers'

/** Vom Wirkungsplan des Fensters zählt nur, welche Fassung er meint; der Dienst rechnet ihn neu. */
const versionOf = ({ plan: { id, version, file }, values }: RunStart) => ({ id, version, file, values })

export function workflowRunStartRoutes(operations: AgentOperationParts) {
  const askStart = askAboutRuns(operations, workflowsStart)
  const askTest = askAboutRuns(operations, workflowsTestService)
  return {
    start: (input: RunStart, sender: WindowConnection) => askStart(versionOf(input), sender),
    testService: ({ run, ...step }: ServiceTest, sender: WindowConnection) =>
      askTest({ ...versionOf(run), ...step }, sender),
    repeat: askAboutRuns(operations, workflowsRepeat),
    deactivate: askWhetherDone(operations, workflowsDeactivate),
    catchUp: askWhetherDone(operations, workflowsCatchUp)
  }
}
