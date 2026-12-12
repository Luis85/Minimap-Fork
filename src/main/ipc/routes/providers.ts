import { providers } from '../../../shared/contract/providers'
import type { ScopeOf } from '../../page/window-scope'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { ProviderRegistry, ProviderPolicy, ProviderPreferencesPort } from '../../providers'
import type { DialogHost } from '../../ports/host-dialog'
import type { AppRouter } from '../sender'

export function routeProviders(
  router: AppRouter,
  registry: ProviderRegistry,
  windows: Pick<WindowRegistry, 'environmentOf'>,
  scopeOf: ScopeOf,
  policy?: ProviderPolicy,
  preferences?: ProviderPreferencesPort,
  dialog?: DialogHost,
  settingsChanged?: () => void
) {
  const rootOf = (page: Page) => (page.isDestroyed() ? undefined : windows.environmentOf(page)?.path)
  const missing = { reason: 'missing-environment' } as const
  const unavailable = { reason: 'unavailable' } as const
  return router.area(providers, {
    preferences: (_, page) => {
      const root = rootOf(page)
      return root && preferences ? preferences.get(root) : unavailable
    },
    savePreferences: (input, page) => {
      const root = rootOf(page)
      if (!root || !preferences) return unavailable
      const saved = preferences.save(root, input)
      if ('value' in saved) settingsChanged?.()
      return saved
    },
    remember: (target, page) => {
      const root = rootOf(page)
      return root && preferences ? preferences.remember(root, target) : unavailable
    },
    executable: (action, page) => {
      const root = rootOf(page)
      if (!root || !preferences) return unavailable
      const scope = scopeOf(page)
      return preferences.executable(
        action,
        () => dialog?.chooseExecutable?.(page) ?? Promise.resolve(null),
        () => scope.alive && rootOf(page) === root
      )
    },
    targets: (which, page) => {
      if (!rootOf(page)) return []
      return which === 'all' && preferences ? preferences.registered() : registry.targets()
    },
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
