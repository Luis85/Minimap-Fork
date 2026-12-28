/**
 * Die Bibliothek der Workflows für das Fenster. Jeder Eintrag geht als Operation durch das Tor: Lesen in
 * `workflow-look-ups.ts` (workflow-board/73), Schreiben in `workflow-writes.ts` (workflow-board/85), Skills in
 * `workflow-skill-writes.ts` (workflow-board/87).
 */
import { workflows } from '../../../shared/contract/workflows'
import type { AppRouter } from '../sender'
import type { AgentOperationParts } from './agent-operations'
import { workflowLookUpRoutes } from './workflow-look-ups'
import { workflowSkillWriteRoutes } from './workflow-skill-writes'
import { workflowWriteRoutes } from './workflow-writes'

export const routeWorkflows = (router: AppRouter, operations: AgentOperationParts) =>
  router.area(workflows, {
    ...workflowLookUpRoutes(operations),
    ...workflowWriteRoutes(operations),
    ...workflowSkillWriteRoutes(operations)
  })
