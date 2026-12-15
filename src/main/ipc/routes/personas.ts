import { personas } from '../../../shared/contract/personas'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { WindowRegistry } from '../../ports/window-registry'
import { listPersonas, savePersona } from '../../studio'
import type { AppRouter } from '../sender'

export function routePersonas(
  router: AppRouter,
  files: EnvironmentFiles,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  const unavailable = { reason: 'unavailable' } as const
  return router.area(personas, {
    list: ({ environment }, sender) => {
      const path = registry.environmentOf(sender)?.path
      return path && path === environment ? listPersonas(files, path) : unavailable
    },
    save: ({ environment, profile, version }, sender) => {
      const path = registry.environmentOf(sender)?.path
      return path && path === environment ? savePersona(files, path, profile, version) : unavailable
    }
  })
}
