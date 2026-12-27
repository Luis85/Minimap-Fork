/** Setzt den Port `ports/ticket-copy-views.ts` auf die Felder der Fenster um (workflow-board/83). */
import type { PreviewFields } from '../ports/preview-fields'
import type { TicketCopyViews } from '../ports/ticket-copy-views'

export function createTicketCopyViews(fields: PreviewFields): TicketCopyViews {
  return {
    field(...at) {
      const field = fields.field(...at)
      if ('reason' in field) return field
      return {
        ...{ included: field.included, begin: field.begin, showAgain: field.showAgain },
        copyOf(ticket) {
          const shown = field.shown()
          return shown?.ticketCopy && shown.entry === ticket ? shown.root : undefined
        },
        show: (ticket, worktree) =>
          field.show(worktree === undefined ? undefined : { root: worktree, entry: ticket, ticketCopy: true })
      }
    }
  }
}
