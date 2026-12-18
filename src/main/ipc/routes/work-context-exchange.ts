/**
 * Anfragen der Austauschfassung (M15, Ticket 67). Es zählt nur der Ordner des Fensters; ein Fenster
 * handelt als Nutzer. Die Arbeitskopie prüft der Dienst an den Zuordnungen; Ereignisse gibt es keine,
 * eine offene Vorschau prüft der Dienst beim Schreiben neu.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { workContextExchange as entries } from '../../../shared/contract/work-context-exchange'
import type { Disposable } from '../../ports/disposable'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { AppRouter } from '../sender'

export function routeWorkContextExchange(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  function inWindow<T>(sender: Page, work: (environment: AbsolutePath) => Promise<T>) {
    const environment = registry.environmentOf(sender)?.path
    return environment ? work(environment) : Promise.resolve({ reason: 'no-environment' as const })
  }
  return router.area(entries, {
    preview: ({ id, checkoutId, selection }, sender) =>
      inWindow(sender, (environment) => contexts.exportPreview(environment, id, checkoutId, selection)),
    write: ({ id, checkoutId, selection, expect }, sender) =>
      inWindow(sender, (environment) => contexts.exportWrite(environment, id, checkoutId, selection, expect))
  })
}
