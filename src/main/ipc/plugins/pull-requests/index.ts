import type { CoreFields } from '../core-fields'
/**
 * Haupt-Teil der Kern-Erweiterung Pull Requests (native-pull-requests): Er baut den Dienst der Pull Requests beim
 * ersten Gebrauch aus Teilen des Kerns (`createPullRequests`) und meldet den Bereich `pullRequests` an. Abgeschaltet
 * enden seine Routen.
 */
import { pullRequestsWithContract } from '../../../../shared/plugins/pull-requests/contract'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import type { Autopilot } from '../../../autopilot'
import { createPullRequests, ensurePersonal, type PrParts } from '../../../pull-requests'
import { createReads } from '../../../pull-requests/reads'
import { packageTickets, type PackageSources } from '../../routes/package-sources'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'
import { whileOpen, type ConnectionScopes } from '../../../page/connection-scope'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface PullRequestsCore {
  git: PrParts['git']
  files: PrParts['files']
  prProfile: PrParts['prProfile']
  workflows: PrParts['workflows']
  workContexts: PackageSources['workContexts']
  board: PackageSources['board']
  boardConfig: PackageSources['boardConfig']
  ports: { pullRequestGit: PrParts['ports']['pullRequestGit']; prPersonalGit?: PrParts['ports']['prPersonalGit'] }
  autopilot: Pick<Autopilot, 'touch'>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
}

type Context = CoreContext<PullRequestsCore, Record<never, never>, typeof pullRequestsWithContract>

export const pullRequestsMain = defineMainPlugin(pullRequestsWithContract, {
  fields: {
    git: true,
    files: true,
    prProfile: true,
    workflows: true,
    workContexts: true,
    board: true,
    boardConfig: true,
    ports: { pullRequestGit: true, prPersonalGit: true },
    autopilot: { touch: true },
    registry: { environmentOf: true },
    scopes: { scopeOf: true }
  } satisfies CoreFields<PullRequestsCore>,
  provides: ({ core, own }: Context) => ({
    service: createPullRequests({
      ...core,
      packageTickets: (root, target, id) => packageTickets(core, root, target, id)
    }),
    reads: own(createReads())
  }),
  routes(router, { core }, { provided: { service, reads } }) {
    const root = (sender: Connection) => core.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    const readKey = ({ id }: Connection, read: 'sync' | 'inspect') => read + ' ' + id
    /** Ein Abruf dieses Fensters: Er endet mit ihm, mit `cancel` und mit dem nächsten derselben Art. */
    const reading = <T>(
      sender: Connection,
      read: 'sync' | 'inspect',
      work: (signal: AbortSignal) => Promise<T>
    ): Promise<T> => whileOpen(core.scopes.scopeOf(sender), (window) => reads.run(readKey(sender, read), window, work))
    return {
      pullRequests: router.area(pullRequests, {
        workflows: (input, sender) => {
          const path = root(sender)
          if (!path) return Promise.resolve(absent)
          return core.ports.pullRequestGit.workflows?.(path, input) ?? Promise.resolve(absent)
        },
        personal: (_, sender) => {
          const environment = core.registry.environmentOf(sender)
          // Eine Sandbox bleibt, wie sie angelegt ist: Eine Arbeitskopie zählte als Änderung (ADR 0048, Entscheidung 9).
          if (environment?.sandbox) return Promise.resolve({ reason: 'unsupported' } as const)
          return environment ? ensurePersonal(core, environment.path, service) : Promise.resolve(absent)
        },
        list: (_, sender) => {
          const path = root(sender)
          return path ? service.list(path) : Promise.resolve(absent)
        },
        inspect: ({ id }, sender) => {
          const path = root(sender)
          return path
            ? reading(sender, 'inspect', (signal) => service.inspect(path, id, signal))
            : Promise.resolve(absent)
        },
        sync: async (_, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await reading(sender, 'sync', (signal) => service.sync(path, signal))
          if ('value' in outcome) core.autopilot.touch(path)
          return outcome
        },
        cancel: ({ read }, sender) => reads.cancel(readKey(sender, read)),
        create: (input, sender) => {
          const path = root(sender)
          return path ? service.create(path, input) : Promise.resolve(absent)
        },
        change: async ({ revision, action }, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await service.change(path, revision, action)
          if ('value' in outcome && action.kind !== 'link-session') core.autopilot.touch(path)
          return outcome
        }
      })
    }
  }
})
