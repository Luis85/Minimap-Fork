/**
 * Anfragen der Arbeitsstände (M15, Tickets 49 und 50). Es zählt nur der Ordner des Fensters;
 * der Hauptprozess ordnet ihn einem Projekt zu und liest und schreibt nur dort. Ein Fenster
 * schreibt als Nutzer: Urheber und Quellsession setzt nie die Oberfläche. Nach einer bestätigten
 * Änderung erfahren alle Umgebungs-Fenster die neue Revision (ADR 0028: erst danach benachrichtigen).
 */
import { workContexts as entries } from '../../../shared/contract/work-contexts'
import type { WorkContextAccess, WorkContext } from '../../../shared/work-contexts/model'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { Page } from '../../ports/page'
import { publish } from '../../page/publish'
import type { AppRouter } from '../sender'

const user = { origin: 'user' } as const

export function routeWorkContexts(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
): Disposable {
  /** Im Ordner des Fensters, sonst `no-environment`. */
  function inWindow<T>(sender: Page, work: (environment: string) => Promise<T>) {
    const environment = registry.environmentOf(sender)?.path
    return environment ? work(environment) : Promise.resolve({ reason: 'no-environment' as const })
  }
  /** Meldet eine geschriebene Revision; Fenster anderer Projekte kennen die ID nicht und übergehen sie. */
  function announce(reply: WorkContextAccess<WorkContext>) {
    if ('value' in reply) {
      const { id, revision } = reply.value
      for (const { page } of registry.environmentPages()) publish(page, entries.changed, { id, revision })
    }
    return reply
  }
  return router.area(entries, {
    list: (_input, sender) => inWindow(sender, (environment) => contexts.list(environment)),
    create: (input, sender) =>
      inWindow(sender, async (environment) =>
        announce(await contexts.create(environment, { ...input, provenance: user }))
      ),
    read: ({ id }, sender) => inWindow(sender, (environment) => contexts.read(environment, id)),
    revision: ({ id, revision }, sender) =>
      inWindow(sender, (environment) => contexts.revision(environment, id, revision)),
    history: ({ id }, sender) => inWindow(sender, (environment) => contexts.history(environment, id)),
    update: ({ id, ...change }, sender) =>
      inWindow(sender, async (environment) =>
        announce(await contexts.update(environment, id, { ...change, provenance: user }))
      ),
    drafts: ({ id }, sender) => inWindow(sender, (environment) => contexts.drafts(environment, id)),
    saveDraft: ({ id, draft }, sender) => inWindow(sender, (environment) => contexts.saveDraft(environment, id, draft)),
    discardDraft: ({ id, draftId }, sender) =>
      inWindow(sender, (environment) => contexts.discardDraft(environment, id, draftId))
  })
}
