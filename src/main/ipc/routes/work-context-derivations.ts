/**
 * Anfragen der abgeleiteten Dokumente (M15, Ticket 64). Es zählt nur der Ordner des Fensters; ein
 * Fenster handelt als Nutzer. Ereignisse gibt es keine: Zustand und Sperre entstehen bei jedem Lesen
 * aus den heutigen Rechten.
 */
import type { AbsolutePath } from '../../../shared/brands'
import { workContextDerivations as entries } from '../../../shared/contract/work-context-derivations'
import type { Disposable } from '../../ports/disposable'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { AppRouter } from '../sender'
import { routeWorkContextContinuations } from './work-context-continuations'
import type { SessionBindings } from './work-contexts'

export function routeWorkContextDerivations(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>,
  sessions: SessionBindings
): Disposable {
  function inWindow<T>(sender: Page, work: (environment: AbsolutePath) => Promise<T>) {
    const environment = registry.environmentOf(sender)?.path
    return environment ? work(environment) : Promise.resolve({ reason: 'no-environment' as const })
  }
  const derived = router.area(entries, {
    list: ({ id }, sender) => inWindow(sender, (environment) => contexts.derivations(environment, id)),
    overview: ({ id, purpose, replace }, sender) =>
      inWindow(sender, (environment) => contexts.overview(environment, id, purpose, replace)),
    redact: ({ id, derivationId, text }, sender) =>
      inWindow(sender, (environment) => contexts.redact(environment, id, derivationId, text)),
    release: ({ id, derivationId, digest }, sender) =>
      inWindow(sender, (environment) => contexts.releaseDerivation(environment, id, derivationId, digest)),
    discard: ({ id, derivationId }, sender) =>
      inWindow(sender, (environment) => contexts.discardDerivation(environment, id, derivationId))
  })
  // Die Fortsetzung in einem neuen Chat (Ticket 70) sichert ihre Übergabe als Ableitung des Nutzers.
  const continuations = routeWorkContextContinuations(router, contexts, registry, sessions)
  return { dispose: () => (derived.dispose(), continuations.dispose()) }
}
