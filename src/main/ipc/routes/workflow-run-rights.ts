/**
 * Was der Mensch am Fenster über die Rechte von Workflows entscheidet (workflow-board/89): je Eintrag die Operation aus
 * `decide-what-workflows-may-do.ts` am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import {
  workflowsActivate,
  workflowsGrant,
  workflowsRevoke,
  workflowsSaveSecret
} from '../../../shared/agent-api/operations/decide-what-workflows-may-do'
import type { RunGrant, RunReason } from '../../../shared/contract/workflow-runs'
import { runReasonOf } from '../../../shared/workflows/run-refusal'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

export function workflowRunRightsRoutes(operations: AgentOperationParts) {
  /** Der Wert mit `ok`, oder der Grund in den Worten der Läufe. */
  function decide<Op extends AgentCall>(operation: Op) {
    const ask = askOperation(operations, operation)
    return async (
      input: Parameters<typeof ask>[0],
      sender: WindowConnection
    ): Promise<{ ok: true; runId?: string } | { reason: RunReason }> => {
      const answer = (await ask(input, sender)) as { reason: string } | { runId?: string }
      return 'reason' in answer ? { reason: runReasonOf(answer.reason) } : { ...answer, ok: true }
    }
  }
  const askGrant = decide(workflowsGrant)
  return {
    grant: (right: RunGrant, sender: WindowConnection) => askGrant({ right }, sender),
    revoke: decide(workflowsRevoke),
    saveSecret: decide(workflowsSaveSecret),
    activate: decide(workflowsActivate)
  }
}
