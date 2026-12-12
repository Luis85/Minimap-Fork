import { providers } from '../../../shared/contract/providers'
import type { ScopeOf } from '../../page/window-scope'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ProviderRegistry, ProviderPolicy } from '../../providers'
import type { AppRouter } from '../sender'

export function routeProviders(
  router: AppRouter,
  registry: ProviderRegistry,
  windows: Pick<WindowRegistry, 'environmentOf'>,
  scopeOf: ScopeOf,
  policy?: ProviderPolicy
) {
  const rootOf = (page: Page) => (page.isDestroyed() ? undefined : windows.environmentOf(page)?.path)
  const missing = { reason: 'missing-environment' } as const
  return router.area(providers, {
    targets: (_, page) => (rootOf(page) ? registry.targets() : []),
    offer: async (input, page) => {
      const root = rootOf(page)
      if (!root) return missing
      const scope = scopeOf(page)
      const probe = () => registry.offer(input)
      const reply = await (policy ? policy.offer(root, input, probe) : probe())
      return scope.alive && rootOf(page) === root ? reply : missing
    }
  })
}
