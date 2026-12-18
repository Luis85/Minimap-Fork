/**
 * Anfragen des lokalen MCP-Zugangs (M15, Ticket 69). Es zählt nur der Ordner des Fensters; die
 * Oberfläche nennt Session, Bindung und Stand. Ob die Session ein Terminal dieses Ordners ist, wie
 * sie heißt und wer sie ist, entscheidet das Gateway. Nach einer erteilten Freigabe prüfen offene
 * Rechteansichten neu.
 */
import { workContextMcp as entries } from '../../../shared/contract/work-context-mcp'
import { workContexts } from '../../../shared/contract/work-contexts'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import { publish } from '../../page/publish'
import type { McpAccess } from '../../work-contexts'
import type { AbsolutePath } from '../../../shared/brands'
import type { Page } from '../../ports/page'
import type { AppRouter } from '../sender'

export function routeWorkContextMcp(
  router: AppRouter,
  access: Pick<McpAccess, 'list' | 'activate' | 'revoke' | 'grant'>,
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
): Disposable {
  // Wie `windowEnvironment` aus `./work-contexts`, das diese Route wieder ausführt; ohne Kreis.
  function inWindow<T>(sender: Page, work: (environment: AbsolutePath) => Promise<T>) {
    const environment = registry.environmentOf(sender)?.path
    return environment ? work(environment) : Promise.resolve({ reason: 'no-environment' as const })
  }
  return router.area(entries, {
    bindings: async (_input, sender) => {
      const environment = registry.environmentOf(sender)?.path
      return environment ? access.list(environment) : []
    },
    activate: ({ session }, sender) => inWindow(sender, (environment) => access.activate(environment, session)),
    revoke: ({ binding }, sender) => inWindow(sender, (environment) => access.revoke(environment, binding)),
    grant: ({ id, binding, use }, sender) =>
      inWindow(sender, async (environment) => {
        const reply = await access.grant(environment, id, binding, use)
        if ('value' in reply)
          for (const { page } of registry.environmentPages()) publish(page, workContexts.accessChanged, { id })
        return reply
      })
  })
}
