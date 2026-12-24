import type { CoreFields } from '../core-fields'
/**
 * Haupt-Teil der Kern-Erweiterung Pull Requests (native-pull-requests): Er baut den Dienst der Pull Requests beim
 * ersten Gebrauch aus Teilen des Kerns (`createPullRequests`) und meldet den Bereich `pullRequests` an. Abgeschaltet
 * enden seine Routen.
 */
import { pullRequestsWithContract } from '../../../../shared/plugins/pull-requests/contract'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { AbsolutePath } from '../../../../shared/brands'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { Connection } from '../../../ports/connection'
import type { Autopilot } from '../../../autopilot'
import { createPullRequests, createReads, ensurePersonal, sourcePlatform, type PrParts } from '../../../pull-requests'
import { packageTickets, type PackageSources } from '../../routes/package-sources'
import type { Capabilities } from '../capabilities'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'
import { whileOpen, type ConnectionScopes } from '../../../page/connection-scope'
import { pullRequestSessions } from './sessions'
import { pullRequestViews } from './view'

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
  capabilities?: Pick<Capabilities, 'get'>
}

type Context = CoreContext<PullRequestsCore, Record<never, never>, typeof pullRequestsWithContract>

/** GitHub und die Plattform einer Erweiterung; deren Anbieter fragt jeder Aufruf neu. */
function everyPlatform({ ports, capabilities }: PullRequestsCore): PrParts['ports']['pullRequestGit'] {
  const source = () => capabilities?.get('pull-request-source')
  return (
    ports.pullRequestGit.withPlatform?.((env) => sourcePlatform(source, env as AbsolutePath)) ?? ports.pullRequestGit
  )
}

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
    scopes: { scopeOf: true },
    capabilities: { get: true }
  } satisfies CoreFields<PullRequestsCore>,
  provides({ core, own }: Context) {
    const service = createPullRequests({
      ...core,
      ports: { ...core.ports, pullRequestGit: everyPlatform(core) },
      packageTickets: (root, target, id) => packageTickets(core, root, target, id)
    })
    return {
      service,
      reads: own(createReads()),
      view: pullRequestViews(core, service),
      sessions: pullRequestSessions(service)
    }
  },
  // Für die Fernsteuerung (remote-control/12, 13); der Kern reicht es weiter, ohne diese Erweiterung zu kennen.
  capabilities: {
    'pull-request-view': ({ provided }) => provided.view,
    'pull-request-sessions': ({ provided }) => provided.sessions
  },
  routes(router, { core }, { provided: { service, reads } }) {
    const root = (sender: Connection) => core.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    const readKey = ({ id }: Connection, read: string) => id + ' ' + read
    /** Ein Abruf dieses Fensters: Er endet mit ihm, mit `cancel` und mit der Erweiterung. */
    const reading = <T>(sender: Connection, read: string, work: (signal: AbortSignal) => Promise<T>): Promise<T> =>
      whileOpen(core.scopes.scopeOf(sender), (window) => reads.run(readKey(sender, read), window, work))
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
        fetchCommits: ({ id }, sender) => {
          const path = root(sender)
          return path ? service.fetchCommits(path, id) : Promise.resolve(absent)
        },
        inspect: ({ id, call, local }, sender) => {
          const path = root(sender)
          return path
            ? reading(sender, 'inspect ' + call, (signal) => service.inspect(path, id, signal, local))
            : Promise.resolve(absent)
        },
        sync: async (_, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await reading(sender, 'sync', (signal) => service.sync(path, signal))
          if ('value' in outcome) core.autopilot.touch(path)
          return outcome
        },
        cancel: (input, sender) =>
          reads.cancel(readKey(sender, input.read === 'sync' ? 'sync' : 'inspect ' + input.call)),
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
