/**
 * Die Fassung eines Tickets aus einem Worktree, für ein Fenster (workflow-board/83): zeigen über `board.show-ticket-copy`,
 * und mit dem Programm des Systems öffnen. Das Öffnen bleibt beim Fenster (E116); welche Datei gilt, sagt für beides
 * dieselbe Operation `board.ticket-copy` wie jedem anderen Aufrufer, nie die Seite.
 */
import { boardTicketCopy } from '../../../shared/agent-api/operations/look-something-up-on-the-board'
import { boardShowTicketCopy } from '../../../shared/agent-api/operations/show-a-ticket-of-a-worktree'
import type { EntryPath } from '../../../shared/brands'
import type { PaneId } from '../../../shared/pane'
import type { WindowConnection } from '../../ports/connection'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { ShellHost } from '../../ports/host-shell'
import { ticketImageToOpen } from '../../workflow'
import type { AgentOperationParts } from './agent-operations'
import { askOperation } from './gate-answers'

interface TicketCopyRouteParts {
  operations: AgentOperationParts
  files: EnvironmentFiles
  shell: Pick<ShellHost, 'openPath'>
}

const main = { kind: 'main' } as const

export function ticketCopyRoutes({ operations, files, shell }: TicketCopyRouteParts) {
  const askCopy = askOperation(operations, boardTicketCopy)
  const askShow = askOperation(operations, boardShowTicketCopy)
  /** Die Datei der Fassung in einem Worktree; `undefined`, wenn die im Hauptordner gilt oder es keine gibt. */
  async function copyOf(ticket: string, sender: WindowConnection) {
    const copy = await askCopy({ ticket }, sender)
    return 'reason' in copy || copy.worktree === null ? undefined : { worktree: copy.worktree, file: copy.file }
  }
  const open = async (target: string) => ({
    kind: (await shell.openPath(target)) === null ? ('opened' as const) : ('failed' as const)
  })
  return {
    async openTicketFile({ path }: { path: string }, sender: WindowConnection) {
      const copy = await copyOf(path, sender)
      return copy ? open(copy.file) : main
    },
    async openTicketImage({ ticket, src }: { ticket: string; src: string }, sender: WindowConnection) {
      const copy = await copyOf(ticket, sender)
      if (!copy) return main
      const target = await ticketImageToOpen(files, copy.worktree, ticket, src)
      return target === undefined ? { kind: 'failed' as const } : open(target)
    },
    async showTicketCopy({ slot, path }: { slot: PaneId; path: EntryPath }, sender: WindowConnection) {
      const shown = await askShow({ ticket: path, slot, window: sender.id }, sender)
      // Ohne das Fenster gilt die Frage nicht mehr; ohne Datei gilt auch keine Kopie.
      if ('reason' in shown) return shown.reason === 'not-found' ? main : { kind: 'stale' as const }
      if (shown.outcome === 'shown' && shown.worktree !== null)
        return { kind: 'shown' as const, worktree: shown.worktree }
      return shown.outcome === 'stale' ? { kind: 'stale' as const } : main
    }
  }
}
