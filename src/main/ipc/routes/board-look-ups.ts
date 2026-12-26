/**
 * Was ein Fenster am Board nachschlägt (workflow-board/71): je Eintrag die Operation aus
 * `look-something-up-on-the-board.ts` am Tor. Eine Adresse für ein Bild gibt es nur hier, denn sie gilt nur in dieser Seite.
 */
import {
  boardCheckFiles,
  boardCheckRoot,
  boardFeaturePlans,
  boardPlanTemplates,
  boardReviewHistory,
  boardTicketImage
} from '../../../shared/agent-api/operations/look-something-up-on-the-board'
import { projectMap } from '../../../shared/contract/project-map'
import type { TemplateFileOrigin } from '../../../shared/workflow/templates'
import { absolutePath } from '../../../shared/brands'
import type { ImageResources } from '../../page/image-resources'
import type { WindowConnection } from '../../ports/connection'
import type { AppRouter } from '../sender'
import { windowImage, type AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

const refused = { kind: 'refused' } as const

export function boardLookUpRoutes(operations: AgentOperationParts, images: ImageResources) {
  const askHistory = askOperation(operations, boardReviewHistory)
  const askRoot = askOperation(operations, boardCheckRoot)
  const askPlan = askOperation(operations, boardPlanTemplates)
  const askFiles = askOperation(operations, boardCheckFiles)
  const askImage = windowImage(operations, boardTicketImage)
  return {
    reviewHistory: (_input: undefined, sender: WindowConnection) => askHistory({}, sender),
    checkRoot: async (root: string, sender: WindowConnection) => (await askRoot({ root }, sender)).problem,
    planTemplates: async (input: { origin: TemplateFileOrigin }, sender: WindowConnection) =>
      (await askPlan(input, sender)).entries,
    existing: async (paths: string[], sender: WindowConnection) =>
      Object.fromEntries((await askFiles({ paths }, sender)).files.map(({ path, exists }) => [path, exists])),
    // Die Seite bekommt nur eine Adresse; unter ihr kommt nie das Bild einer anderen Fassung.
    ticketImage: async (input: { ticket: string; src: string }, sender: WindowConnection) => {
      const environment = operations.registry.environmentOf(sender)?.path
      if (!environment) return refused
      const owner = images.forPage(sender)
      const found = await askImage(input, sender)
      if ('reason' in found) {
        if (found.reason === 'missing') return { kind: 'missing' as const }
        return found.reason === 'too-large' ? { kind: 'tooLarge' as const } : refused
      }
      const { worktree } = found.value
      const url = owner.issue({
        root: worktree === null ? environment : absolutePath(worktree),
        async read() {
          const image = await askImage(input, sender)
          return 'data' in image && image.value.worktree === worktree ? image : undefined
        }
      })
      return url ? { kind: 'image' as const, url } : refused
    }
  }
}

/** Die Pläne eines Features für die Projektkarte; die Karte selbst kommt als Strom `board.watch-map`. */
export function routeProjectMap(router: AppRouter, operations: AgentOperationParts) {
  const askPlans = askOperation(operations, boardFeaturePlans)
  return router.area(projectMap, { plans: askPlans })
}
