/**
 * Die Routen der Oberfläche im Zusammenbau: Aus dem, was `compose.ts` gebaut hat, entsteht `RouteDependencies`,
 * die Routen melden sich an und der Erweiterungs-Host startet danach. Was eine Route Neues braucht, kommt hier
 * dazu, nicht in `compose.ts`; Werte, die schon unter dem Namen der Route bereitstehen, gehen unverändert durch.
 */
import { createImports } from '../outside-file-sync'
import { routeAll, type RouteDependencies } from '../ipc/routes/all'
import { accountTurns } from '../providers'
import type { ScopeOf } from '../page/connection-scope'
import type { Broadcast } from '../page/publish'
import type { AppCommands } from '../ports/menu-host'
import type { TicketClaims } from '../ports/ticket-claims'
import type { Sessions } from '../sessions'
import type { AppWindows } from '../windows'
import type { AppParts } from './app-parts'
import { explorerParts } from './explorer-parts'
import { nativeTools } from './native-lifecycle'
import type { hostOf } from './extension-host-parts'
import type { createLifecycle } from './lifecycle'
import type { localToolsOf } from './offered'
import { profileRoutes } from './route-resources'
import { createReleases } from '../releases'
import { workflowConfigOf } from '../workflow'
import type { schemeParts } from './scheme-parts'
import { workflowTicketClaim } from './ticket-claims'
import { wireReviews } from './wire-reviews'
import { workContextParts, type workContextStorage } from './work-context-parts'
import { withWorkflowActors } from './workflow-actors'

/** Was der Zusammenbau schon unter dem Namen der Route hält. */
type DirectRoutes = Pick<
  RouteDependencies,
  | 'platform'
  | 'claudeCalls'
  | 'callOverrides'
  | 'programs'
  | 'prompts'
  | 'cli'
  | 'directTerminalFor'
  | 'claudeStatus'
  | 'providersStatus'
  | 'data'
  | 'pty'
  | 'terminals'
  | 'nativeSessions'
  | 'preview'
  | 'providers'
  | 'preferences'
  | 'unattendedAccount'
  | 'policy'
  | 'ownership'
  | 'ollama'
  | 'accounts'
  | 'gitFiles'
  | 'git'
  | 'trackActivity'
  | 'studioInventory'
  | 'files'
  | 'watcher'
  | 'board'
  | 'leave'
  | 'quit'
  | 'registry'
  | 'scopes'
  | 'liveEvents'
  | 'eventJournal'
  | 'ownEvents'
  | 'localEvents'
  | 'userExtensions'
  | 'images'
  | 'agentProvider'
  | 'system'
  | 'appFiles'
  | 'list'
  | 'opener'
  | 'costs'
  | 'sandboxes'
  | 'language'
  | 'claudeReady'
  | 'settings'
  | 'mcpEndpoint'
  | 'agentAccess'
  | 'clientTokens'
  | 'agentDoor'
  | 'startReport'
  | 'tray'
  | 'autopilot'
  | 'contributions'
  | 'guests'
> & { ticketClaims: TicketClaims }

/** Was die Routen aus dem Zusammenbau erst ableiten oder unter anderem Namen bekommen. */
interface RouteWiring {
  traces: Parameters<typeof routeAll>[2]
  gitMain: Parameters<typeof routeAll>[3]
  parts: AppParts
  profile: ReturnType<AppParts['profile']>
  own: ReturnType<typeof createLifecycle>['own']
  log: Parameters<typeof wireReviews>[0]['log'] & RouteDependencies['log']
  events: Parameters<typeof wireReviews>[0]['events'] & RouteDependencies['events']
  scopeOf: ScopeOf
  broadcast: Broadcast
  sessions: Sessions
  actions: RouteDependencies['sessions']
  windows: Pick<AppWindows, 'showStartWindow'>
  /** Das Menü der App; es entsteht erst nach den Routen, darum erst beim Aufruf gefragt. */
  appMenu: () => AppCommands | undefined
  hosted: ReturnType<typeof hostOf>
  previewTickets: ReturnType<typeof schemeParts>['previewTickets']
  workContexts: ReturnType<typeof workContextStorage>
  offers: ReturnType<typeof localToolsOf>['offers']
  /** Die Fähigkeiten des Kerns; zugleich das Register der Werkzeugsätze für Sessions. */
  capabilities: NonNullable<RouteDependencies['capabilities']> & RouteDependencies['sessionTools']
  router: Parameters<typeof routeAll>[0]
}

/** Meldet die Routen an (der Abbau meldet sie über `own` wieder ab) und startet danach den Erweiterungs-Host. */
export function routeRequests(direct: DirectRoutes, wiring: RouteWiring): void {
  const { parts, profile, own, log, events, hosted, git } = { ...wiring, git: direct.git }
  const { files, nativeSessions, registry, board } = direct
  const { reviews: reviewProfile, boardConfig } = profile
  const { agentProvider, policy } = direct
  const reviewer = direct.unattendedAccount.of
  const dependencies: RouteDependencies = {
    ...direct,
    ...(parts.imports && { imports: own(createImports(parts.imports(direct.appFiles.file('outside-file-sync')))) }),
    automaticReview: own(
      wireReviews({ board, boardConfig, reviewProfile, nativeSessions, files, registry, events, log, git, reviewer })
    ),
    claimTicket: workflowTicketClaim(direct.ticketClaims, direct.autopilot, direct.claudeStatus),
    imageNetwork: parts.imageNetwork,
    gitCli: parts.gitCli,
    sessionIdOf: wiring.sessions.sessionIdOfAttachId,
    sessions: wiring.actions,
    ...nativeTools(parts),
    windows: {
      showStartPage: wiring.windows.showStartWindow,
      showMenu: (page, point) => parts.menus.popupAppMenu(page, point)
    },
    commands: {
      run: (page, id) => wiring.appMenu()?.run(page, id),
      recording: () => wiring.appMenu()?.recording() ?? false
    },
    worktrees: git.worktrees,
    events,
    ...hosted.routes,
    // Dateien, Vorschau, Suche und Checkout je Fenster.
    ...explorerParts({
      files,
      watcher: direct.watcher,
      scopeOf: wiring.scopeOf,
      log,
      images: direct.images,
      previewTickets: wiring.previewTickets,
      textSearch: parts.textSearch
    }),
    // Der Basisordner kommt vom Board: bei jedem Lesen neu, und mit jedem Stand, den es einem Fenster zeigt.
    releases: own(
      createReleases({
        files,
        watcher: direct.watcher,
        scopeOf: wiring.scopeOf,
        log,
        rootOf: async (environment) => (await workflowConfigOf({ boardConfig, files }, environment)).root,
        onBoard: board.watch.onSnapshot
      })
    ),
    assistantProvider: agentProvider.turns
      ? { ...agentProvider, turns: accountTurns(direct.unattendedAccount, (id) => direct.providers.agent(id), policy) }
      : agentProvider,
    ...parts.workflowPorts,
    menus: parts.menus,
    ...profileRoutes(profile, log),
    log,
    // Arbeitsstände und ihr optionaler MCP-Zugang (M15, Tickets 49 und 69).
    ...workContextParts({
      own,
      parts,
      appFiles: direct.appFiles,
      platform: direct.platform,
      cli: direct.cli,
      workContexts: wiring.workContexts,
      sessions: wiring.sessions,
      nativeSessions,
      broadcast: wiring.broadcast
    }),
    ports: parts.pluginPorts,
    capabilities: wiring.capabilities,
    sessionTools: wiring.capabilities,
    localTools: wiring.offers
  }
  own(
    routeAll(
      wiring.router,
      withWorkflowActors(dependencies, parts.setupShell, parts.gitFiles, parts.workflowHttp),
      wiring.traces,
      wiring.gitMain
    )
  )
  hosted.start()
}
