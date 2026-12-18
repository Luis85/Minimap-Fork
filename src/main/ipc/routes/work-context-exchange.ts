/**
 * Anfragen der Austauschfassung (M15, Ticket 67). Es zählt nur der Ordner des Fensters; ein Fenster
 * handelt als Nutzer. Die Arbeitskopie prüft der Dienst an den Zuordnungen; eine offene Vorschau prüft der
 * Dienst beim Schreiben neu. Ein Import (Ticket 68) meldet seine Revision wie jede Änderung.
 */
import { workContextExchange as entries } from '../../../shared/contract/work-context-exchange'
import { workContexts as contextEntries } from '../../../shared/contract/work-contexts'
import { publish } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkContexts } from '../../work-contexts'
import type { AppRouter } from '../sender'

const noEnvironment = { reason: 'no-environment' } as const

export function routeWorkContextExchange(
  router: AppRouter,
  contexts: WorkContexts,
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
): Disposable {
  const folderOf = (sender: Page) => registry.environmentOf(sender)?.path
  return router.area(entries, {
    async preview({ id, checkoutId, selection }, sender) {
      const folder = folderOf(sender)
      return folder ? contexts.exportPreview(folder, id, checkoutId, selection) : noEnvironment
    },
    async write({ id, checkoutId, selection, expect, decisions, withdraw }, sender) {
      const folder = folderOf(sender)
      if (!folder) return noEnvironment
      return contexts.exportWrite(folder, id, checkoutId, selection, expect, { decisions, withdraw })
    },
    async importPreview({ id, checkoutId }, sender) {
      const folder = folderOf(sender)
      return folder ? contexts.importPreview(folder, id, checkoutId) : noEnvironment
    },
    async importApply({ id, checkoutId, ...input }, sender) {
      const folder = folderOf(sender)
      if (!folder) return noEnvironment
      const reply = await contexts.importApply(folder, id, checkoutId, input)
      // Eine übernommene Revision melden wie jede andere Änderung; offene Ansichten lesen neu.
      if ('value' in reply && reply.value.kind === 'imported')
        for (const { page } of registry.environmentPages())
          publish(page, contextEntries.changed, { id, revision: reply.value.revision })
      return reply
    }
  })
}
