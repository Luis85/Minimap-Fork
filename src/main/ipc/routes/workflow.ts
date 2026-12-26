/** Anfragen des Bereichs Workflow-Board. */
import type { AbsolutePath } from '../../../shared/brands'
import { workflow } from '../../../shared/contract/workflow'
import type { PathPlatform } from '../../../shared/path-containment'
import type { Logger } from '../../ports/logger'
import type { BoardConfig } from '../../ports/board-config'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppFiles } from '../../host'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { EnvironmentServices } from '../../ports/environment-services'
import type { ShellHost } from '../../ports/host-shell'
import {
  createReviewNotes,
  decideTicket,
  type Board,
  boardWriteOf,
  publishLinks,
  closedTicketPart,
  notesRootOf,
  returnSources,
  reviewQueue,
  type ReviewParts
} from '../../workflow'
import { forgetLink, pendingLinks, rememberLink } from '../../../shared/workflow/pending-links'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { ImageResources } from '../../page/image-resources'
import type { ScopeOf } from '../../page/connection-scope'
import { reviewReaderIn } from './review-reader'
import { reviewLookUpRoutes } from './review-look-ups'
import { environmentPathIn } from './window'
import type { IndependentState, IndependentSwitch } from '../../../shared/workflow/independent-review'
import type { AgentOperationParts } from './agent-operations'
import { boardChangeRoutes } from './board-changes'
import { boardFeatureRoutes } from './board-features'
import { boardLookUpRoutes } from './board-look-ups'
import { boardSettingsRoutes } from './board-settings'
import { quickRoutes } from './quick-accept'
import { reviewAdoptionRoute } from './review-adoption'
import { reviewWriteRoutes } from './review-writes'
import { featureMarkRoutes } from './feature-marks'
import { ticketCopyRoutes } from './ticket-copies'
import type { Connection } from '../../ports/connection'

/** Was die Routen des Boards brauchen. Kommt aus dem Zusammenbau (`app/compose.ts`). */
export interface WorkflowParts extends ReviewParts {
  automaticReview?:
    | {
        set(root: AbsolutePath, on: boolean): IndependentSwitch
        read(root: AbsolutePath, path: string): Promise<IndependentState>
      }
    | undefined
  files: EnvironmentFiles
  images: ImageResources
  /** Das Tor der Agenten-API für ein Fenster (agenten-zugriff/43): Was eine Operation liest, fragt die Route dort. */
  operations: AgentOperationParts
  /** Die Dienste der Umgebung (agenten-zugriff/54): die Bilder der Tickets und die schnelle Abnahme. */
  services: EnvironmentServices
  /** Das Board: Gedächtnis des Lesens, Warteschlange und Wächter der Umgebungen (architecture/94). */
  board: Board
  boardConfig: BoardConfig
  appFiles: Pick<AppFiles, 'file'>
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  /** „Datei öffnen“ eines Tickets aus einem Worktree (worktree-management/12). */
  shell: Pick<ShellHost, 'openPath'>
  scopeOf: ScopeOf
  /** Wie Ordner verglichen werden, etwa die Umgebungen in `epic-sessions.json` (kosten/13). */
  pathPlatform: PathPlatform
  log: Logger
}

export function routeWorkflow(router: AppRouter, parts: WorkflowParts): Disposable {
  const { files, reviewProfile, registry } = parts
  const environmentPathOf = environmentPathIn(registry)
  const notes = createReviewNotes(reviewProfile)
  const queued = reviewQueue(parts)
  /** Unter welchem Ordner die Notizen des Fensters liegen; ein Dienst der Umgebung fragt dasselbe (`notesRootOf`). */
  const notesRoot = (sender: Connection) =>
    notesRootOf(reviewReaderIn(registry, sender, environmentPathOf(sender)), parts.reviewThreads?.())
  const history = parts.board?.state?.reviewHistory
  const marks = featureMarkRoutes(parts, environmentPathOf, boardWriteOf)
  return router.area(workflow, {
    ...boardSettingsRoutes(parts.operations),
    ...boardChangeRoutes(parts.operations),
    ...boardLookUpRoutes(parts.operations, parts.images),
    ...reviewLookUpRoutes(parts.operations),
    ...quickRoutes(parts, notes, queued, notesRoot),
    ...reviewWriteRoutes(parts.operations),
    ...ticketCopyRoutes(parts),
    ...reviewAdoptionRoute(parts, environmentPathOf, boardWriteOf),
    ...marks,
    ...boardFeatureRoutes(parts.operations, marks),
    decide: async (input, sender) => {
      const board = await boardWriteOf(parts, environmentPathOf(sender))
      const root = await notesRoot(sender)
      if (input.action.kind === 'accept' && (await parts.reviewBusy?.(board.environmentPath, input.path)))
        return { write: { kind: 'refused', reason: 'gone' }, handedOff: false } as const
      const result = await queued(root, input.path, () =>
        decideTicket(
          board,
          root,
          notes,
          input,
          returnSources(parts, reviewReaderIn(registry, sender, board.environmentPath), root)
        )
      )
      if (result.write.kind === 'saved' && input.action.kind === 'return')
        history?.record(board.environmentPath, input.path, 'objection')
      parts.board.watch.refreshWorkflow(sender)
      return result
    },
    setIndependentReview: (on, sender) =>
      parts.automaticReview?.set(environmentPathOf(sender), on) ?? { reason: 'unsaved' as const },
    releaseTicketImage: (url, sender) => parts.images.forPage(sender).revoke(url),
    pendingLinks: (_input, sender) => pendingLinks(environmentPathOf(sender)),
    rememberLink: (link, sender) =>
      publishLinks(parts, environmentPathOf(sender), rememberLink(environmentPathOf(sender), link)),
    forgetLink: ({ sessionId }, sender) =>
      publishLinks(parts, environmentPathOf(sender), forgetLink(environmentPathOf(sender), sessionId)),
    closedForAgents: (ticket, sender) => closedTicketPart(parts.board.state, files, environmentPathOf(sender), ticket)
  })
}
