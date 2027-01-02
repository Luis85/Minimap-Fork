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
import { withTicketSessions } from './board-sessions'
import { boardWriteOf, knownFolder, type BoardTicketsParts, type BoardWriteParts } from './board-tickets'
import { ticketRefusal } from './closed-ticket'
import { createTakeBacks, systemClock } from './take-backs'
import { copyOfTicket } from './worktree-board'
import { updateTicket } from './write-ticket'

/** So lange lässt sich eine schnelle Abnahme zurücknehmen. */
const UNDO_MS = 15_000

/** Die Teile zum Schreiben, dazu der Wächter: Nach einer Rücknahme liest jeder neu, der dem Board folgt. */
type QuickAcceptanceParts = BoardWriteParts &
  Pick<BoardTicketsParts, 'registry' | 'pathPlatform'> & { board: Pick<BoardTicketsParts['board'], 'watch'> }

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
  (parts: QuickAcceptanceParts, clock = systemClock) =>
  (environment: AbsolutePath): SharedService<QuickAcceptance> => {
    const takeBacks = createTakeBacks<Previous>(clock, UNDO_MS)

    function seenBy(viewer: ServiceViewer): QuickAcceptance {
      const files = agentView(parts.files, viewer)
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
          return { ticket: write.ticket, ...takeBacks.put({ ticket: write.ticket, text }) }
        },
        async undo(token) {
          const held = takeBacks.peek(token)
          // Liegt das Ticket für den Aufrufer in Minimaps Datenordner, erfährt er nichts und verbraucht nichts.
          if (!held || (await ticketRefusal(viewer, parts.board.state, parts.files, environment, held.ticket.path)))
            return expired
          const taken = takeBacks.take(token)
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
          parts.board.watch.refresh(knownFolder(parts, environment), ticket.path)
          const restored = readTicket(ticket.path, result.text, result.version)
          if (!restored) return failed
          // Wie das Board es zeigt, mit dem, was nur dieser Rechner weiß.
          const shown = withTicketSessions(restored, parts.board.state.sessions?.of(environment) ?? [])
          return { ticket: copy ? { ...shown, worktree: copy } : shown }
        }
      }
    }

    return { for: seenBy, dispose: () => takeBacks.dispose() }
  }
