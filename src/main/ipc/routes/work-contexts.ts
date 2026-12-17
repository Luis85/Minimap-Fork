/**
 * Anfragen der Arbeitsstände (M15, Ticket 49). Es zählt nur der Ordner des Fensters;
 * der Hauptprozess ordnet ihn einem Projekt zu und liest und schreibt nur dort.
 */
import { workContexts as entries } from '../../../shared/contract/work-contexts'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { Page } from '../../ports/page'
import type { AppRouter } from '../sender'

export function routeWorkContexts(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  /** Im Ordner des Fensters, sonst `no-environment`. */
  function inWindow<T>(sender: Page, work: (environment: string) => Promise<T>) {
    const environment = registry.environmentOf(sender)?.path
    return environment ? work(environment) : Promise.resolve({ reason: 'no-environment' as const })
  }
  return router.area(entries, {
    list: (_input, sender) => inWindow(sender, (environment) => contexts.list(environment)),
    create: (draft, sender) => inWindow(sender, (environment) => contexts.create(environment, draft)),
    read: ({ id }, sender) => inWindow(sender, (environment) => contexts.read(environment, id)),
    update: ({ id, ...change }, sender) => inWindow(sender, (environment) => contexts.update(environment, id, change))
  })
}
