import type { ReviewAdoption } from '../../../shared/contract/workflow-review'
import type { AbsolutePath } from '../../../shared/brands'
import type { Connection } from '../../ports/connection'
import { adoptReview, type BoardWrite } from '../../workflow'
import type { WorkflowParts } from './workflow'

/** Übernimmt das Prüfergebnis einer Session ins Ticket. Die Umgebung kommt ausschließlich vom fragenden Fenster. */
export function reviewAdoptionRoute(
  parts: WorkflowParts,
  environmentPathOf: (page: Connection) => AbsolutePath,
  build: (parts: WorkflowParts, base: AbsolutePath) => Promise<BoardWrite>
) {
  return {
    adoptReview: async (input: ReviewAdoption, sender: Connection) => {
      const root = environmentPathOf(sender)
      const board = await build(parts, root)
      const result = await adoptReview(board, parts, input, () => parts.registry.environmentOf(sender)?.path === root)
      if (result.kind === 'saved') parts.board.watch.refreshWorkflow(sender)
      return result
    }
  }
}
