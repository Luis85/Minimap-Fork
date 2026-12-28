/** Anfragen des Bereichs Workflow-Board. */
import { workflow } from '../../../shared/contract/workflow'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { ShellHost } from '../../ports/host-shell'
import { type Board, publishLinks, closedTicketPart } from '../../workflow'
import { forgetLink, pendingLinks, rememberLink } from '../../../shared/workflow/pending-links'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { ImageResources } from '../../page/image-resources'
import { reviewLookUpRoutes } from './review-look-ups'
import { environmentPathIn } from './window'
import type { AgentOperationParts } from './agent-operations'
import { boardChangeRoutes } from './board-changes'
import { boardDecisionRoutes } from './board-decisions'
import { boardFeatureRoutes } from './board-features'
import { boardLookUpRoutes } from './board-look-ups'
import { boardSettingsRoutes } from './board-settings'
import { reviewWriteRoutes } from './review-writes'
import { ticketCopyRoutes } from './ticket-copies'

/** Was die Routen des Boards brauchen. Kommt aus dem Zusammenbau (`app/compose.ts`). */
export interface WorkflowParts {
  files: EnvironmentFiles
  images: ImageResources
  /** Das Tor der Agenten-API für ein Fenster (agenten-zugriff/43): Was eine Operation liest oder schreibt, fragt die Route dort. */
  operations: AgentOperationParts
  /** Das Board: Gedächtnis des Lesens, Warteschlange und Wächter der Umgebungen (architecture/94). */
  board: Board
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  /** „Datei öffnen“ eines Tickets aus einem Worktree (worktree-management/12). */
  shell: Pick<ShellHost, 'openPath'>
  log: Logger
}

export function routeWorkflow(router: AppRouter, parts: WorkflowParts): Disposable {
  const { files, registry } = parts
  const environmentPathOf = environmentPathIn(registry)
  const decisions = boardDecisionRoutes(parts.operations)
  return router.area(workflow, {
    ...boardSettingsRoutes(parts.operations),
    ...boardChangeRoutes(parts.operations),
    ...boardLookUpRoutes(parts.operations, parts.images),
    ...reviewLookUpRoutes(parts.operations),
    ...reviewWriteRoutes(parts.operations),
    ...ticketCopyRoutes(parts),
    ...decisions,
    ...boardFeatureRoutes(parts.operations, decisions),
    releaseTicketImage: (url, sender) => parts.images.forPage(sender).revoke(url),
    pendingLinks: (_input, sender) => pendingLinks(environmentPathOf(sender)),
    rememberLink: (link, sender) =>
      publishLinks(parts, environmentPathOf(sender), rememberLink(environmentPathOf(sender), link)),
    forgetLink: ({ sessionId }, sender) =>
      publishLinks(parts, environmentPathOf(sender), forgetLink(environmentPathOf(sender), sessionId)),
    closedForAgents: (ticket, sender) => closedTicketPart(parts.board.state, files, environmentPathOf(sender), ticket)
  })
}
