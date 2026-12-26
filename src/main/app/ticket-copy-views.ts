/** Setzt den Port `ports/ticket-copy-views.ts` auf die Vorschau je Fenster um (workflow-board/83). */
import type { PreviewWatch } from '../explorer'
import type { TicketCopyViews } from '../ports/ticket-copy-views'
import type { WindowRegistry } from '../ports/window-registry'
import type { Views } from '../view'

interface TicketCopyViewParts {
  views: Pick<Views, 'windowFor' | 'snapshotOf'>
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Die Vorschau entsteht erst mit den Routen; bis dahin gibt es kein Feld. */
  previews(): Pick<PreviewWatch, 'showPreview' | 'showAgain' | 'begin' | 'shownIn'> | undefined
}

export function createTicketCopyViews({ views, registry, previews }: TicketCopyViewParts): TicketCopyViews {
  return {
    field(environment, slot, windowId) {
      const watch = previews()
      const which = windowId === undefined ? views.windowFor(environment) : { window: { windowId } }
      if ('reason' in which) return which
      const { windowId: id } = which.window
      // Aus dem Verzeichnis, nicht aus der gemeldeten Ansicht: Ein neues Fenster fragt, bevor es etwas gemeldet hat.
      const found = registry.environmentPages().find(({ page }) => page.id === id)
      if (!found || !watch) return { reason: 'no-window' }
      if (found.environment.path !== environment) return { reason: 'outside-scope' }
      const { page } = found
      return {
        included: views.snapshotOf(id)?.included ?? false,
        copyOf(ticket) {
          const shown = watch.shownIn(page, slot)
          return shown?.ticketCopy && shown.entry === ticket ? shown.root : undefined
        },
        begin: () => watch.begin(page, slot),
        showAgain: () => watch.showAgain(page, slot),
        show: (ticket, worktree) =>
          watch.showPreview(worktree ?? environment, slot, worktree === undefined ? undefined : ticket, page, true)
      }
    }
  }
}
