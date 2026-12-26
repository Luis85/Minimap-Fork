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
import type { AbsolutePath, EntryPath } from '../../../shared/brands'
import { listedPath } from '../../../shared/workflow/paths'
import type { BoardLookup } from '../../ports/board-lookup'
import type { EnvironmentServices, KernelServices, NoService } from '../../ports/environment-services'
import type { TicketCopyViews } from '../../ports/ticket-copy-views'
import type { OperationHandler } from '../gate'

export interface TicketCopyHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardLookup'>>
  /** Die Felder der Fenster; ohne sie gibt es keins (`no-window`). */
  ticketCopies?: TicketCopyViews | undefined
}

type Field = Exclude<ReturnType<TicketCopyViews['field']>, { reason: string }>
type Copy = Awaited<ReturnType<BoardLookup['ticketCopy']>> | NoService

const main = { ok: true, value: { outcome: 'main', worktree: null } } as const
const shows = (worktree: AbsolutePath) => ({ ok: true, value: { outcome: 'shown', worktree } }) as const

/** Das Fenster fragt: Sein Feld zeigt ab jetzt die geltende Fassung, oder keine Kopie mehr. */
function turned(field: Field, entry: EntryPath, copy: Copy) {
  if ('reason' in copy) {
    if (copy.reason === 'not-found') field.show(entry, undefined)
    return copy
  }
  field.show(entry, copy.worktree)
  return copy.worktree === undefined ? main : shows(copy.worktree)
}

/** Ein anderer fragt: Das Feld liest nur neu, was es schon zeigt. */
function refreshed(field: Field, copy: Copy, shown: AbsolutePath | undefined) {
  if ('reason' in copy) return copy
  if (copy.worktree === undefined) return main
  if (copy.worktree !== shown) return { reason: 'not-visible' } as const
  field.showAgain()
  return shows(copy.worktree)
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
      const shown = field.copyOf(entry)
      if (!isOwner(caller) && shown === undefined) return { reason: 'not-visible' }
      // Nur die Anfrage des Fensters überholt eine frühere: Ein fremder Aufruf verdrängte sonst seine eigene.
      const current = isOwner(caller) ? field.begin() : () => field.copyOf(entry) === shown
      const copy = await services.use('boardLookup', { caller, environment }, (lookup) => lookup.ticketCopy(ticket))
      if (!current()) return { ok: true, value: { outcome: 'stale', worktree: null } }
      return isOwner(caller) ? turned(field, entry, copy) : refreshed(field, copy, shown)
    }
  }
  return { 'board.show-ticket-copy': show } as const
}
