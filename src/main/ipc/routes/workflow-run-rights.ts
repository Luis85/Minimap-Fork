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
import type { RunGrant } from '../../../shared/contract/workflow-runs'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askWhetherDone } from './workflow-run-answers'

export function workflowRunRightsRoutes(operations: AgentOperationParts) {
  const askGrant = askWhetherDone(operations, workflowsGrant)
  return {
    grant: (right: RunGrant, sender: WindowConnection) => askGrant({ right }, sender),
    revoke: askWhetherDone(operations, workflowsRevoke),
    saveSecret: askWhetherDone(operations, workflowsSaveSecret),
    activate: askWhetherDone(operations, workflowsActivate)
  }
}
