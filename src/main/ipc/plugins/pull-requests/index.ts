/**
 * Haupt-Teil der Kern-Erweiterung Pull Requests (native-pull-requests): Er baut den Dienst der Pull Requests beim
 * ersten Gebrauch aus Teilen des Kerns (`createPullRequests`) und meldet den Bereich `pullRequests` an. Abgeschaltet
 * enden seine Routen.
 */
import { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import { createPullRequests, type PrParts } from '../../../pull-requests'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface PullRequestsCore {
  git: PrParts['git']
  files: PrParts['files']
  prProfile: PrParts['prProfile']
  workflows: PrParts['workflows']
  workContexts: PrParts['workContexts']
  ports: { pullRequestGit: PrParts['ports']['pullRequestGit'] }
  registry: Pick<WindowRegistry, 'environmentOf'>
}

type Context = CoreContext<PullRequestsCore, Record<never, never>, typeof pullRequestsPlugin>

export const pullRequestsMain = defineMainPlugin(pullRequestsPlugin, {
  provides: ({ core }: Context) => createPullRequests(core),
  routes(router, { core }, { provided: service }) {
    const root = (sender: Connection) => core.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    return {
      pullRequests: router.area(pullRequests, {
        list: (_, sender) => {
          const path = root(sender)
          return path ? service.list(path) : Promise.resolve(absent)
        },
        inspect: ({ id }, sender) => {
          const path = root(sender)
          return path ? service.inspect(path, id) : Promise.resolve(absent)
        },
        create: (input, sender) => {
          const path = root(sender)
          return path ? service.create(path, input) : Promise.resolve(absent)
        },
        change: ({ revision, action }, sender) => {
          const path = root(sender)
          return path ? service.change(path, revision, action) : Promise.resolve(absent)
        }
      })
    }
  }
})
