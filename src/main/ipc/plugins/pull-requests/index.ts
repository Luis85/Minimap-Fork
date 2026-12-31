import type { CoreFields } from '../core-fields'
/**
 * Haupt-Teil der Kern-Erweiterung Pull Requests (native-pull-requests): Er baut den Dienst der Pull Requests beim
 * ersten Gebrauch aus Teilen des Kerns (`createPullRequests`) und meldet den Bereich `pullRequests` an. Abgeschaltet
 * enden seine Routen. `./events.ts` meldet `pull-requests.*` aus dem regelmäßigen Lesen (workflows/71).
 */
import { pullRequestsWithContract } from '../../../../shared/plugins/pull-requests/contract'
import { autopilotTemplates } from '../../../../shared/plugins/pull-requests/autopilots'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { AbsolutePath } from '../../../../shared/brands'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { WatchedLogger } from '../../../ports/logger'
import type { ChatWakes } from '../../../ports/chat-wakes'
import type { WindowConnection } from '../../../ports/connection'
import type { Settings } from '../../../settings'
import type { Autopilot } from '../../../autopilot'
import type { MachineLabels } from '../../../costs'
import {
  createFetches,
  createPullRequestClaims,
  createPullRequests,
  createReads,
  createRecordFeatures,
  ensurePersonal,
  sourcePlatform,
  watchRecordFolders,
  type PrParts
} from '../../../pull-requests'
import type { FileWatcher } from '../../../ports/file-watcher'
import { workflowConfigOf } from '../../../workflow'
import { packageTickets, type PackageSources } from '../../routes/package-sources'
import type { Capabilities } from '../capabilities'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'
import type { AgentOperationParts } from '../../routes/agent-operations'
import { whileOpen, type ConnectionScopes } from '../../../page/connection-scope'
import { createPullRequestEvents } from './events'
import { pullRequestLookUps } from './look-ups'
import { pullRequestHandlers } from './operations'
import { pullRequestSessions } from './sessions'
import { linkFromDevice, ticketLinks } from './ticket-links'
import { createPullRequestStreams } from './streams'
import { pullRequestViews } from './view'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface PullRequestsCore {
  git: PrParts['git']
  files: PrParts['files']
  watcher: FileWatcher
  /** `during` nennt das Lesen der Akten in der Aufzeichnung (remote-control/538). */
  log?: Pick<WatchedLogger, 'error' | 'during'>
  prProfile: PrParts['prProfile']
  workflows: PrParts['workflows']
  workContexts: PackageSources['workContexts']
  board: PackageSources['board']
  boardConfig: PackageSources['boardConfig']
  ports: { pullRequestGit: PrParts['ports']['pullRequestGit']; prPersonalGit?: PrParts['ports']['prPersonalGit'] }
  autopilot: Pick<Autopilot, 'touch'>
  /** Wer dieser Rechner ist (workflows/85). */
  machine: Pick<MachineLabels, 'identity'>
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  opener: { openEnvironments(): readonly AbsolutePath[] }
  /** „Pull Requests zugleich“ und der Abstand der Abfragen (workflows/86). */
  settings: Pick<Settings, 'get' | 'onSet'>
  /** Was Chats abonniert haben (remote-control/138). */
  chatWakes: Pick<ChatWakes, 'of' | 'sessions' | 'onSaved'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
  capabilities?: Pick<Capabilities, 'get'>
  /** Womit ein Fenster die Operationen dieser Erweiterung am Tor fragt (git/14). */
  agentGate: AgentOperationParts['gate']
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
    watcher: true,
    log: true,
    prProfile: true,
    workflows: true,
    workContexts: true,
    board: true,
    boardConfig: true,
    ports: { pullRequestGit: true, prPersonalGit: true },
    autopilot: { touch: true },
    scopes: { scopeOf: true },
    capabilities: { get: true },
    machine: { identity: true },
    registry: { environmentOf: true, environmentPages: true },
    opener: { openEnvironments: true },
    settings: { get: true, onSet: true },
    chatWakes: { of: true, sessions: true, onSaved: true },
    agentGate: true
  } satisfies CoreFields<PullRequestsCore>,
  provides(context: Context) {
    const { core } = context
    // Eine Grenze für alles, was ein Aufrufer bei der Plattform nachliest (git/14).
    const fetches = createFetches()
    const service = createPullRequests({
      ...core,
      fetches,
      recordFolders: context.own(watchRecordFolders(core.watcher)),
      ports: { ...core.ports, pullRequestGit: everyPlatform(core) },
      projectChecks: () => core.capabilities?.get('project-checks'),
      packageTickets: (root, target, id) => packageTickets(core, root, target, id)
    })
    const claims = createPullRequestClaims({
      remote: (root) => core.ports.pullRequestGit.claims(root),
      machine: () => core.machine.identity(),
      readings: () => watch.readings(),
      limit: () => core.settings.get('pullRequestsAtOnce'),
      fetches,
      changed: () => streams.tell()
    })
    // Der Stapel zeigt sie in jedem Fenster, nicht nur in dem ihres Ordners (workflows/90).
    const streams = context.own(
      createPullRequestStreams({
        state: (root) => watch.state(root),
        stands: () => claims.stands(),
        nameOf: (root) =>
          core.registry.environmentPages().find(({ environment }) => environment.path === root)?.environment.name
      })
    )
    const backlogOf = async (root: AbsolutePath) => (await workflowConfigOf(core, root)).root
    const features = createRecordFeatures({
      ...{ files: core.files, git: core.git },
      backlogOf
    })
    const { during } = core.log ?? {}
    const named: typeof features = during
      ? { ...features, refresh: (...asked) => during('pull-requests.features', () => features.refresh(...asked)) }
      : features
    const watch = createPullRequestEvents(core, context, { ...claims, told: () => streams.tell() }, named)
    const unlisten = core.settings.onSet((key) => {
      if (key === 'pullRequestsInterval') watch.retime()
    })
    context.own({ dispose: unlisten })
    return {
      service: { ...service, fetches, claims, streams, watch, features },
      linkTickets: ticketLinks({ service, backlogOf, changed: (root) => core.autopilot.touch(root) }),
      reads: context.own(createReads()),
      ...pullRequestViews(core, service),
      sessions: pullRequestSessions(service)
    }
  },
  // Für die Fernsteuerung (remote-control/12, 13, 23); der Kern reicht es weiter, ohne diese Erweiterung zu kennen.
  capabilities: {
    'pull-request-view': ({ provided }) => provided.view,
    'pull-request-sessions': ({ provided }) => provided.sessions,
    'pull-request-tickets': ({ provided }) => ({ link: linkFromDevice(provided.linkTickets) }),
    'pull-request-handover': ({ provided }) => provided.handover
  },
  operations: ({ provided: { service, linkTickets } }) => pullRequestHandlers({ ...service, linkTickets }),
  routes(router, { core }, { provided: { service, reads, view } }) {
    const root = (sender: WindowConnection) => core.registry.environmentOf(sender)?.path
    const absent = { reason: 'unavailable' } as const
    const readKey = ({ id }: WindowConnection, read: string) => id + ' ' + read
    /** Ein Abruf dieses Fensters: Er endet mit ihm, mit `cancel` und mit der Erweiterung. */
    const reading = <T>(
      sender: WindowConnection,
      read: string,
      work: (signal: AbortSignal) => Promise<T>
    ): Promise<T> => whileOpen(core.scopes.scopeOf(sender), (window) => reads.run(readKey(sender, read), window, work))
    const lookUps = pullRequestLookUps({
      operations: { gate: core.agentGate, registry: core.registry, scopeOf: core.scopes.scopeOf },
      reading
    })
    return {
      pullRequests: router.area(pullRequests, {
        list: lookUps.list,
        inspect: lookUps.inspect,
        claim: lookUps.claim,
        linkTickets: lookUps.linkTickets,
        workflows: async (input, sender) => {
          if (input.op === 'list' || input.op === 'logs') return lookUps.workflows(input, sender)
          const path = root(sender)
          const { pr: _pr, ...request } = input
          if (!path) return absent
          const outcome = await core.ports.pullRequestGit.workflows?.(path, request)
          // Eine Liste, die gerade noch geholt wird, kennt den neuen Versuch nicht.
          service.fetches.written(path, input.repository)
          return outcome ?? absent
        },
        personal: (_, sender) => {
          const environment = core.registry.environmentOf(sender)
          // Eine Sandbox bleibt, wie sie angelegt ist: Eine Arbeitskopie zählte als Änderung (ADR 0048, Entscheidung 9).
          if (environment?.sandbox) return Promise.resolve({ reason: 'unsupported' } as const)
          return environment ? ensurePersonal(core, environment.path, service) : Promise.resolve(absent)
        },
        readNow: async (_, sender) => {
          const path = root(sender)
          return path ? { value: await service.watch.readNow(path) } : absent
        },
        releaseClaim: async (input, sender) => {
          const path = root(sender)
          return path ? service.claims.release(path, input) : absent
        },
        setFastlane: async (input, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await service.setFastlane(path, input)
          // Erst mit dem neuen Lesen gilt sie für die Autopiloten; die Antwort wartet darauf.
          if ('value' in outcome) await service.watch.readNow(path)
          return outcome
        },
        projectChecks: ({ id, ...at }, sender) => {
          const path = root(sender)
          return path ? service.projectChecks(path, id, at) : Promise.resolve(absent)
        },
        checkOutcome: ({ id, run }, sender) => {
          const path = root(sender)
          return path ? service.checkOutcome(path, id, run) : Promise.resolve(absent)
        },
        tickets: async ({ id }, sender) => {
          const path = root(sender)
          if (!path) return absent
          const read = await view.content({ root: path, id })
          if ('reason' in read) return read
          const { glance, view: shown } = read.value
          return { value: { tickets: shown.tickets, ...(glance.progress && { progress: glance.progress }) } }
        },
        fetchCommits: ({ id }, sender) => {
          const path = root(sender)
          return path ? service.fetchCommits(path, id) : Promise.resolve(absent)
        },
        sync: async (_, sender) => {
          const path = root(sender)
          if (!path) return absent
          const outcome = await reading(sender, 'sync', (signal) => service.sync(path, signal))
          if (!('value' in outcome)) return outcome
          core.autopilot.touch(path)
          // Derselbe Vergleich wie im Takt: So meldet Minimap nichts doppelt und übergeht nichts (workflows/71).
          void service.watch.readNow(path)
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
          if ('reason' in outcome) return outcome
          if (action.kind !== 'link-session' && action.kind !== 'unlink-session') core.autopilot.touch(path)
          if (action.kind === 'fastlane') void service.watch.readNow(path)
          return outcome
        }
      })
    }
  },
  // Ein offener Ordner startet sie: Seine Autopiloten hören auf Pull Requests, ohne dass jemand die Seite öffnet.
  contributes: {
    environmentOpened({ provided: { service } }, root) {
      const watching = service.watch.open(root)
      return {
        dispose() {
          // Erst die Ströme: Danach folgt niemand mehr dem Stand dieser Umgebung.
          service.streams.environmentClosed(root)
          watching.dispose()
        }
      }
    },
    // Die Bedingungen eines Workflowschritts am Pull Request (workflows/73).
    pullRequestFacts: ({ provided: { service } }) => ({ ...service.watch.facts, featuresOf: service.features.of }),
    // Der Anspruch vor dem Start eines Autopiloten (workflows/85).
    pullRequestClaims: ({ provided }) => provided.service.claims.port,
    // Dieselben Vorlagen wie in der Ansicht (Slot `autopilotTemplates`), für Vorschläge der Agenten (workflows/78).
    autopilotTemplates: () => ({ of: autopilotTemplates })
  }
})
