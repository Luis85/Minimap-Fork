/**
 * Was der Mensch am Fenster über die Rechte von Workflows entscheidet (workflow-board/89): je Eintrag die Operation aus
 * `decide-what-workflows-may-do.ts` am Tor, in der Antwortform, die die Oberfläche kennt.
 */
import {
  workflowsActivate,
  workflowsGrant,
  workflowsRevoke,
  workflowsSaveSecret
} from '../../../shared/agent-api/operations/decide-what-workflows-may-do'
import {
  workflowsDecideGrantRequest,
  workflowsPendingGrantRequests
} from '../../../shared/agent-api/operations/ask-for-a-grant'
import type { RunGrant } from '../../../shared/contract/workflow-runs'
import { runReasonOf } from '../../../shared/workflows/run-refusal'
import type { DecidedRequest } from '../../../shared/workflows/grant-requests'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'
import { askAboutRuns, askWhetherDone } from './workflow-run-answers'

export function workflowRunRightsRoutes(operations: AgentOperationParts) {
  const askGrant = askWhetherDone(operations, workflowsGrant)
  const askDecide = askOperation(operations, workflowsDecideGrantRequest)
  const askPending = askAboutRuns(operations, workflowsPendingGrantRequests)
  return {
    requests: (_: undefined, sender: WindowConnection) => askPending({}, sender),
    async decide(decided: DecidedRequest, sender: WindowConnection) {
      const answer = await askDecide(decided, sender)
      if (!('reason' in answer)) return { ok: true as const }
      const { reason } = answer
      return { reason: reason === 'not-found' ? ('missing' as const) : runReasonOf(reason) }
    },
    grant: (right: RunGrant, sender: WindowConnection) => askGrant({ right }, sender),
    revoke: askWhetherDone(operations, workflowsRevoke),
    saveSecret: askWhetherDone(operations, workflowsSaveSecret),
    activate: askWhetherDone(operations, workflowsActivate)
  }
}
