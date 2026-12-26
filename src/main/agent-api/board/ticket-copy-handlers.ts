/**
 * Der Handler von `board.show-ticket-copy` (workflow-board/83): Er stellt die Vorschau eines Feldes auf die geltende
 * Fassung eines Tickets. Welche das ist, sagt dieselbe Frage wie bei `board.ticket-copy`, nie das Fenster.
 *
 * Nur das Fenster selbst richtet ein Feld neu ein. Für jeden anderen muss es die Kopie schon zeigen: Unter einem Editor
 * mit der Datei des Hauptordners stünde sonst der Text aus dem Worktree, und Speichern schriebe ihn in den Hauptordner.
 * Gilt inzwischen eine andere Fassung, bleibt das Feld für ihn, wie es ist: Nur eine eigene Anfrage des Fensters ändert, was
 * es darüber sagt, und ein fremder Text stünde unter dem Hinweis auf den alten Worktree.
 */
import { isOwner } from '../../../shared/agent-api/caller'
import type { boardShowTicketCopy } from '../../../shared/agent-api/operations/show-a-ticket-of-a-worktree'
import { listedPath } from '../../../shared/workflow/paths'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import type { TicketCopyViews } from '../../ports/ticket-copy-views'
import type { OperationHandler } from '../gate'

export interface TicketCopyHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardLookup'>>
  /** Die Felder der Fenster; ohne sie gibt es keins (`no-window`). */
  ticketCopies?: TicketCopyViews | undefined
}

export function ticketCopyHandlers({ services, ticketCopies }: TicketCopyHandlerParts) {
  const fieldOf: TicketCopyViews['field'] = (...at) => ticketCopies?.field(...at) ?? { reason: 'no-window' }
  const show: OperationHandler<typeof boardShowTicketCopy> = {
    async scope({ caller: { environment }, input }) {
      const field = fieldOf(environment, input.slot, input.window)
      return 'reason' in field ? field : { environment, pageIncluded: field.included }
    },
    async run({ caller, scope: { environment }, input: { ticket, slot, window } }) {
      const field = fieldOf(environment, slot, window)
      if ('reason' in field) return field
      const entry = listedPath(ticket)
      if (entry === undefined) return { reason: 'not-found' }
      const byWindow = isOwner(caller)
      const shown = byWindow ? undefined : field.copyOf(entry)
      if (!byWindow && shown === undefined) return { reason: 'not-visible' }
      const current = field.begin()
      const copy = await services.use('boardLookup', { caller, environment }, (lookup) => lookup.ticketCopy(ticket))
      if (!current()) return { ok: true, value: { outcome: 'stale', worktree: null } }
      const worktree = 'reason' in copy ? undefined : copy.worktree
      if ('reason' in copy && copy.reason !== 'not-found') return copy
      if (!byWindow && worktree !== undefined && worktree !== shown) return { reason: 'not-visible' }
      if (byWindow || worktree !== undefined) field.show(entry, worktree)
      if ('reason' in copy) return { reason: 'not-found' }
      return { ok: true, value: { outcome: worktree ? 'shown' : 'main', worktree: worktree ?? null } }
    }
  }
  return { 'board.show-ticket-copy': show } as const
}
