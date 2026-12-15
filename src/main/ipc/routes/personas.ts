import type { AppData } from '../../ports/app-data'
import { personas } from '../../../shared/contract/personas'
import type { Disposable } from '../../ports/disposable'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { WindowRegistry } from '../../ports/window-registry'
import { listPersonas, savePersona, localDraft } from '../../studio'
import type { AppRouter } from '../sender'

export function routePersonas(
  router: AppRouter,
  files: EnvironmentFiles,
  registry: Pick<WindowRegistry, 'environmentOf'>,
  data: AppData
): Disposable {
  const unavailable = { reason: 'unavailable' } as const
  return router.area(personas, {
    list: ({ environment }, sender) => {
      const path = registry.environmentOf(sender)?.path
      return path && path === environment ? listPersonas(files, path) : unavailable
    },
    local: ({ environment, id, draft }, sender) => {
      const path = registry.environmentOf(sender)?.path
      if (!path || path !== environment) return unavailable
      return localDraft(data, path, id, draft)
    },
    save: ({ environment, profile, version, release }, sender) => {
      const path = registry.environmentOf(sender)?.path
      return path && path === environment ? savePersona(files, path, profile, version, release) : unavailable
    }
  })
}
