/**
 * Anfragen des Dev-Browsers (agent-driven-interactions/61): die Antwort eines Fensters auf `studio-dev.show` und
 * der Einstieg des Nutzers. Das Ziel gilt nur in der Umgebung des Fensters und nur aus dem Studio-Register.
 */
import { studioDev } from '../../../shared/contract/studio-dev'
import type { DevViews, StudioSources } from '../../studio'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

/** Was die Route vom Studio-Werkzeug braucht. */
export interface StudioDevParts {
  devViews: Pick<DevViews, 'shown'>
  devSources: Pick<StudioSources, 'sessionTarget'>
}

export function routeStudioDev(
  router: AppRouter,
  tool: () => StudioDevParts,
  registry: Pick<WindowRegistry, 'environmentOf'>
) {
  return router.area(studioDev, {
    shown: ({ view, outcome }, sender) => tool().devViews.shown(sender, view, outcome),
    target: async ({ session }, sender) => {
      const environment = registry.environmentOf(sender)?.path
      if (!environment) return { reason: 'no-environment' as const }
      return tool().devSources.sessionTarget(environment, session)
    }
  })
}
