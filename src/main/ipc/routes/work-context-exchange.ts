/**
 * Anfragen der Austauschfassung (M15, Ticket 67). Es zählt nur der Ordner des Fensters; ein Fenster
 * handelt als Nutzer. Die Arbeitskopie prüft der Dienst an den Zuordnungen; Ereignisse gibt es keine,
 * eine offene Vorschau prüft der Dienst beim Schreiben neu.
 */
import { workContextExchange as entries } from '../../../shared/contract/work-context-exchange'
import type { Disposable } from '../../ports/disposable'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { AppRouter } from '../sender'

const noEnvironment = { reason: 'no-environment' } as const

export function routeWorkContextExchange(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  const folderOf = (sender: Page) => registry.environmentOf(sender)?.path
  return router.area(entries, {
    async preview({ id, checkoutId, selection }, sender) {
      const folder = folderOf(sender)
      return folder ? contexts.exportPreview(folder, id, checkoutId, selection) : noEnvironment
    },
    async write({ id, checkoutId, selection, expect }, sender) {
      const folder = folderOf(sender)
      return folder ? contexts.exportWrite(folder, id, checkoutId, selection, expect) : noEnvironment
    }
  })
}
