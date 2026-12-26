/**
 * Der Dienst „Schnelle Abnahme“ einer Umgebung (Port `ports/quick-acceptance.ts`, workflow-board/75). Er hält je Token
 * den Text des Tickets von vor der Abnahme (`take-backs.ts`); heraus kommt der nur als wiederhergestelltes Ticket. Gelesen
 * und geschrieben wird mit den Dateien, wie der Aufrufer sie sieht (`agentView`).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { FileReason } from '../../shared/file-problem'
import type { Change } from '../../shared/workflow/apply-change'
import { readTicket } from '../../shared/workflow/markdown'
import type { Ticket } from '../../shared/workflow/model'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer, SharedService } from '../ports/environment-services'
import type { QuickAcceptance } from '../ports/quick-acceptance'
import { boardWriteOf, type BoardWriteParts } from './board-tickets'
import { createTakeBacks, systemClock, takeBackHolder } from './take-backs'
import { copyOfTicket } from './worktree-board'
import { updateTicket } from './write-ticket'

/** So lange lässt sich eine schnelle Abnahme zurücknehmen. */
const UNDO_MS = 15_000

/** Was eine Rücknahme braucht: das Ticket nach der Abnahme und sein Text davor. */
interface Previous {
  ticket: Ticket
  text: string
}
const confirm = { reason: 'confirm' } as const
const changed = { reason: 'changed' } as const
const expired = { reason: 'expired' } as const
const failed = { reason: 'failed' } as const

function failure(reason: FileReason) {
  return reason === 'changed' || reason === 'missing' ? changed : failed
}

/** Ergibt den Dienst je Umgebung. */
export const createQuickAcceptances =
  (parts: BoardWriteParts, clock = systemClock) =>
  (environment: AbsolutePath): SharedService<QuickAcceptance> => {
    const takeBacks = createTakeBacks<Previous>(clock, UNDO_MS)

    function seenBy(viewer: ServiceViewer): QuickAcceptance {
      const files = agentView(parts.files, viewer)
      const holder = takeBackHolder(viewer)
      return {
        async accept(path, hash, allowed) {
          const board = await boardWriteOf({ ...parts, files }, environment)
          let text: string | undefined
          const action = { kind: 'accept' } as const
          const change: Change = { kind: 'review', action, date: '', notes: [] }
          const write = await updateTicket(board, path, hash, change, async (ticket, _, before) => {
            if (!(await allowed(ticket))) return false
            text = before
            return true
          })
          if (write.kind === 'changed') return changed
          if (write.kind === 'refused') return confirm
          if (write.kind !== 'saved' || text === undefined) return failed
          return { ticket: write.ticket, ...takeBacks.put({ ticket: write.ticket, text }, holder) }
        },
        async undo(token) {
          const taken = takeBacks.take(token, holder)
          if (!taken) return expired
          const { ticket, text } = taken.item
          const copy = await copyOfTicket(parts.board.state, files, environment, ticket.path)
          if (copy !== ticket.worktree) return changed
          // Geprüft und geschrieben wird in einem Griff: `update` schreibt nur auf die Fassung nach der Abnahme.
          const write = () => (taken.valid() ? text : undefined)
          const result = await files.update(copy ?? environment, ticket.path, write, {
            expect: { version: ticket.hash }
          })
          if ('reason' in result) return failure(result.reason)
          if (!result.written) return expired
          const restored = readTicket(ticket.path, result.text, result.version)
          if (!restored) return failed
          return { ticket: copy ? { ...restored, worktree: copy } : restored }
        }
      }
    }

    return { for: seenBy, dispose: () => takeBacks.dispose() }
  }
