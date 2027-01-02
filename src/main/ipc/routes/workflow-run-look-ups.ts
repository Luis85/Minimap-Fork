/**
 * Was ein Fenster über die Workflow-Läufe liest (workflow-board/88): je Eintrag die Operation aus `read-the-workflow-runs.ts`
 * am Tor, in der Antwortform, die die Oberfläche kennt. Liste und Auslöser liest es nach jeder neuen Revision
 * (`workflowRuns.changed`) neu und nimmt dafür den Stand des Stroms; dem Stapel folgt es selbst.
 */
import {
  workflowsEffectPlan,
  workflowsListRuns,
  workflowsRunBasis,
  workflowsStartableAgents,
  workflowsWatchRuns,
  workflowsWatchTriggers
} from '../../../shared/agent-api/operations/read-the-workflow-runs'
import { runReasonOf } from '../../../shared/workflows/run-refusal'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation, askSnapshot } from './gate-answers'

export function workflowRunLookUpRoutes(operations: AgentOperationParts) {
  const askRuns = askSnapshot(operations, workflowsWatchRuns)
  const askTriggers = askSnapshot(operations, workflowsWatchTriggers)
  const askOlder = askOperation(operations, workflowsListRuns)
  const askAgents = askOperation(operations, workflowsStartableAgents)
  const askPlan = askOperation(operations, workflowsEffectPlan)
  const askBasis = askOperation(operations, workflowsRunBasis)
  return {
    list: async (_input: undefined, sender: WindowConnection) => {
      const { runs, background, problem } = await askRuns({}, sender)
      return problem ? { reason: problem } : { items: runs, ...(background.length && { background }) }
    },
    older: async (input: { after?: string | undefined }, sender: WindowConnection) => {
      const answer = await askOlder(input, sender)
      return 'reason' in answer ? { reason: runReasonOf(answer.reason) } : answer
    },
    one: async ({ runId }: { runId: string }, sender: WindowConnection) => {
      const { runs, problem } = await askRuns({ run: runId }, sender)
      return problem ? { reason: problem } : { item: runs[0] }
    },
    triggers: async (_input: undefined, sender: WindowConnection) => {
      const { actor, entries, problem } = await askTriggers({}, sender)
      return problem || actor === null ? { reason: problem ?? ('unavailable' as const) } : { actor, entries }
    },
    agents: async (_input: undefined, sender: WindowConnection) => (await askAgents({}, sender)).agents,
    preview: async (input: { id: string; version: string; file: string }, sender: WindowConnection) => {
      const answer = await askPlan(input, sender)
      return 'reason' in answer ? { reason: runReasonOf(answer.reason) } : answer
    },
    basis: async (input: { runId: string; head: string }, sender: WindowConnection) =>
      (await askBasis(input, sender)).basis
  }
}
