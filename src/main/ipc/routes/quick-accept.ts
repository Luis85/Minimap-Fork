import type { AbsolutePath } from '../../../shared/brands'
import type { QuickRequest } from '../../../shared/contract/workflow-review'
import type { WindowConnection } from '../../ports/connection'
import type { NoService } from '../../ports/environment-services'
import { boardWriteOf, verifiedQuick, type createReviewNotes, type createSerially } from '../../workflow'
import { windowServices } from './agent-operations'
import { reviewReaderIn } from './review-reader'
import type { WorkflowParts } from './workflow'

const confirm = { reason: 'confirm' } as const
const expired = { reason: 'expired' } as const

const noService = (answer: object): answer is NoService =>
  'reason' in answer && (answer.reason === 'environment-not-open' || answer.reason === 'extension-off')

/**
 * Schnelle Abnahme und ihre Rücknahme für ein Fenster. Beides tut der Dienst der Umgebung (`ports/quick-acceptance.ts`,
 * workflow-board/75); hier stehen die Prüfung davor (`verifiedQuick`) und die Warteschlange, die sich die Abnahme mit
 * Notizen und Entscheidungen desselben Tickets teilt.
 */
export function quickRoutes(
  parts: WorkflowParts,
  notes: ReturnType<typeof createReviewNotes>,
  serial: ReturnType<typeof createSerially>,
  rootOf: (page: WindowConnection) => Promise<AbsolutePath | undefined>
) {
  const servicesOf = windowServices(parts)
  return {
    async quickAccept(input: QuickRequest, sender: WindowConnection) {
      const shown = servicesOf(sender)
      if ('reason' in shown) return confirm
      const { environment } = shown
      const root = await rootOf(sender)
      if (!root) return confirm
      const board = await boardWriteOf(parts, environment)
      const { stillAsked } = reviewReaderIn(parts.registry, sender, environment)
      const reply = await serial(JSON.stringify([root, input.path]), () =>
        shown.use('quickAcceptance', (quick) =>
          quick.accept(input.path, input.hash, (ticket) =>
            verifiedQuick({ parts, board, stillAsked, root, ticket, input }, notes).catch(() => false)
          )
        )
      )
      if ('ticket' in reply) parts.board.watch.refreshWorkflow(sender)
      return noService(reply) ? confirm : reply
    },
    async undoQuick(token: string, sender: WindowConnection) {
      const shown = servicesOf(sender)
      if ('reason' in shown) return expired
      const reply = await shown.use('quickAcceptance', (quick) => quick.undo(token))
      if ('ticket' in reply) parts.board.watch.refreshWorkflow(sender)
      return noService(reply) ? expired : reply
    }
  }
}
