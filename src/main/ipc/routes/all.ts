import type { NativeExtensions } from '../../ports/native-extensions'
/**
 * Alle Routen der App an einer Stelle. Je Bereich prüft `router.area` beim Übersetzen, dass jeder Eintrag einen
 * Handler hat; dass jeder Bereich hier aufgerufen wird, prüft der Test `coverage.test.ts`.
 */
import { pathPlatformFor } from '../../../shared/path-containment'
import type { AppFiles, SystemHost } from '../../host'
import type { ChatPreview, PreviewGuests } from '../../chat-preview'
import type { StudioToolCalls } from '../../ports/local-tools'
import type { ExplorerWatch, FileSearch, PreviewWatch, TextSearches } from '../../explorer'
import type { ClaudeReady, ClaudeStatusKeeper, ProviderStatusKeeper } from '../../claude-check'
import type { AppLanguage } from '../../i18n'
import type { EnvironmentFile, EnvironmentOpener } from '../../environment'
import type { ProfileRoutes } from '../profile-routes'
import type { ClaudeCli } from '../../ports/claude-cli'
import type { ClaudeData } from '../../ports/claude-data'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { Git } from '../../ports/git'
import type { GitFiles } from '../../ports/git-files'
import type { HostPlatform } from '../../ports/host-platform'
import type { AppCommands, MenuHost } from '../../ports/menu-host'
import type { FolderLog, StartReporter, TracePorts } from '../../diagnostics'
import type { PtyPort } from '../../ports/pty'
import type { WindowRegistry } from '../../ports/window-registry'
import type { NativeSessions, Sessions } from '../../sessions'
import type { Settings } from '../../settings'
import { reviewTreesOf, type Board } from '../../workflow'
import type { Autopilot } from '../../autopilot'
import type { Leave } from '../../windows'
import type { Quit } from '../../quit'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import type { ImageResources } from '../../page/image-resources'
import type { ConnectionScopes } from '../../page/connection-scope'
import type { Terminals } from '../../terminal'
import { routeApp, type AppWindowShell } from './app'
import type { AgentProvider } from '../../ports/agent-provider'
import { routeWorkflowAssistant } from './workflow-assistant'
import { assistantsOf } from './assistants'
import { prAutomation } from './pr-automation'
import { routeAutopilot } from './autopilot'
import type { InventoryRoutes } from '../../page/runtime-inventory'
import { routeProjectMap } from './project-map'
import { routeClipboard } from './clipboard'
import { costRequestsOf } from './cost-requests-parts'
import { routeCosts } from './costs'
import { disposeAll } from '../../lifecycle'
import { mainPlugins, type PluginPorts } from '../plugins'
import type { Capabilities } from '../plugins/capabilities'
import type { SessionToolsRegister } from '../../sessions'
import type { CoreContributions } from '../plugins/contributions'
import type { ExtensionToolAnswers } from '../plugins/extension-tool-answers'
import type { CoreApiClient } from '../plugins/core-context'
import { pluginEventCatalog } from '../plugins/plugin-events'
import { switchMainPlugins } from '../plugins/switch'
import { createSwitchOff } from '../plugins/switch-off'
import { routeEnvironments } from './environments'
import { routeExplorer } from './explorer'
import { worktreeHoldChecks } from './worktree-holds'
import { routeNewSession, type NewSessionRouteDependencies } from './new-session'
import { chatTerminal } from './handoff-terminal'
import { routeNative } from './native'
import { scheduledChecks } from './native-automation'
import { routePreview } from './preview'
import { routeProviderSection } from './provider-routes-parts'
import type { ProviderRegistry, ProviderPolicy, ProviderPreferencesPort } from '../../providers'
import { routeImports } from './outside-import'
import type { Imports } from '../../outside-file-sync'
import { routeRecent } from './recent'
import { routeWorkContextAreas } from './work-context-areas'
import type { McpAccess, WorkContexts } from '../../work-contexts'
import { routeSearch } from './search'
import { routeSessions, type SessionsDependencies } from './sessions'
import { routeSettings } from './settings'
import { routeMcpEndpoint } from './mcp-endpoint'
import { routeEnvironmentFile } from './environment-file'
import { routeMcpProject } from './mcp-project'
import { routeSandbox } from './sandbox'
import { routeSetup } from './setup'
import { routeBrowser } from './browser'
import { routeShell } from './shell'
import { routeTerminal } from './terminal'
import { routeWorkflow, type WorkflowParts } from './workflow'
import { routeWorkflowRuns, type RunActors } from './workflow-runs'
import { routeWorkflows } from './workflows'
import { createInterceptors } from '../../workflows'
import { createSerially } from '../../../shared/util/serially'
import { routeWorkflowImport, type ImportSources } from './workflow-import'
import { setupPolicy } from './setup-policy'
import { routeEvents } from './events'
import { connectExtensionEvents, extensionEventsOf, routeExtensionEvents } from './extension-events'
import { routeExtensionApi } from './extension-api'
import { extensionApiParts } from './extension-api-parts'
import { routeUserExtensions, type HostRoutes } from './user-extensions'
import { routeExtensionHost } from './extension-host'
import type { UserExtensions } from '../plugins/user-extensions'
import type { LiveEvents, OwnEventSink } from '../../page/event-sink'
import type { EventSink } from '../../ports/event-sink'
import type { LocalEvents } from '../../page/local-events'
import type { EventId } from '../../../shared/brands'
import type { CoreEvent } from '../../../shared/contract/events'
import type { EventJournal } from '../../ports/event-journal'

/**
 * Was der Zusammenbau den Routen gibt (`app/compose.ts`); jede Route nimmt sich ihren Teil.
 * `ImportSources`: Quelle und Planer von „Anforderungen importieren“ (workflow-board/60).
 */
export interface RouteDependencies extends ImportSources, ProfileRoutes, InventoryRoutes {
  /** Die Abos der Ereignisse des Katalogs je Verbindung (erweiterungen/14). */
  liveEvents: Pick<LiveEvents, 'subscribe' | 'ack'>
  /** Das Journal der Ereignisse zum Nachlesen (erweiterungen/15). */
  eventJournal: Pick<EventJournal, 'since'>
  /** Der Sink für eigene Ereignisse der Erweiterungen (erweiterungen/16). */
  ownEvents: OwnEventSink
  /** Der Sink für Ereignisse des Kerns, die eine Route selbst feststellt (Workflow-Läufe, architecture/128). */
  events: Pick<EventSink, 'publish'>
  /** Abonnenten im Hauptprozess: die Haupt-Teile der Kern-Erweiterungen (architecture/124). */
  localEvents?: Pick<LocalEvents, 'on' | 'every'>
  /** Der Lader der Nutzer-Erweiterungen (erweiterungen/10), mit dem Entwicklermodus (erweiterungen/13). */
  userExtensions: Pick<
    UserExtensions,
    'list' | 'trust' | 'revokeTrust' | 'keyOf' | 'environmentOf' | 'manifestOf' | 'readyManifests' | 'exemptionChanged'
  >
  /** Die Aufsicht über den Erweiterungs-Host-Prozess und der Neustart der App (erweiterungen/12). */
  extensionHost: HostRoutes & Parameters<typeof routeExtensionHost>[1]
  /** Der Client der API v1 für die Kern-Erweiterungen (erweiterungen/19); ohne ihn scheitert erst ein Zugriff auf `api`. */
  coreApi?: CoreApiClient | undefined
  remote?: import('../../ports/remote-control').RemoteControl | undefined
  extensions?: NativeExtensions | undefined
  preview: ChatPreview
  workflowActors?: RunActors | undefined
  workflowCipher?: import('../../ports/workflow-cipher').WorkflowCipher | undefined
  platform: HostPlatform
  cli: ClaudeCli
  directTerminalFor?: NewSessionRouteDependencies['directTerminalFor']
  claudeStatus: Pick<ClaudeStatusKeeper, 'status' | 'recheck'>
  providersStatus: Pick<ProviderStatusKeeper, 'status' | 'recheck'>
  data: ClaudeData
  sessionIdOf: NewSessionRouteDependencies['sessionIdOf']
  pty: PtyPort
  /** Die Terminals und der Zugang zu den Sessions (sessions/48). */
  terminals: Terminals
  sessions: Omit<SessionsDependencies, 'list' | 'registry' | 'terminals' | 'menus' | 'scopes' | 'log' | 'quit'>
  windows: AppWindowShell
  /** Befehle des App-Menüs aus der Suche (suche/02). */
  commands: AppCommands
  imports?: Imports
  imageNetwork: import('../../ports/image-network').ImageNetwork
  /** Kostenbuch (kosten/05) und Preise (kosten/03) für die Ansicht „Kosten“ (kosten/06). */
  costs: import('../../costs').CostParts
  gitFiles: GitFiles
  /** Der eine Weg zu Git (Port `Git`, architecture/134), gebaut in der festen Erweiterung Git. */
  git: Git
  /** Die Worktrees der Umgebungen (worktree-management/08), die Gruppe `worktrees` des Ports `Git`. */
  worktrees: Git['worktrees']
  files: EnvironmentFiles
  /** Der Wächter der App (Port `FileWatcher`, architecture/91). */
  watcher: FileWatcher
  /** Das Board: Gedächtnis des Lesens, Warteschlange und Wächter der Fenster (architecture/94). */
  board: Board
  automaticReview?: WorkflowParts['automaticReview']
  /** Die Rückfragen mit ihrem Zustand (architecture/94). */
  leave: Leave
  quit: Quit
  registry: WindowRegistry
  /** Die Bereiche der Fenster, einmal im Zusammenbau gebaut (architecture/84). */
  scopes: ConnectionScopes
  /** Was ein Fenster höchstens einmal hat, je Zusammenbau eigens gebaut (architecture/99). */
  explorers: ExplorerWatch
  /** `ENVIRONMENT.md` je Fenster (ADR 0038). */
  environmentFile: EnvironmentFile
  previews: PreviewWatch
  images: ImageResources
  searches: FileSearch
  /** Die Textsuche je Fenster (suche/06). */
  texts: TextSearches
  assistantProvider?: AgentProvider
  /** Der Anbieter für Züge im Hintergrund, ohne Hülle der Richtlinie (Kern-Erweiterungen wie die Inbox). */
  agentProvider: AgentProvider
  system: SystemHost
  /** Kontextmenüs (Port `MenuHost`, architecture/93). */
  menus: MenuHost
  appFiles: AppFiles
  nativeSessions: NativeSessions
  providers: ProviderRegistry
  policy: ProviderPolicy
  ownership: import('../../providers').SessionOwnership
  preferences: ProviderPreferencesPort
  /** Zustand und Modelle von Ollama für die Einstellungen (ollama-integration/09); fehlt: „nicht installiert“. */
  ollama?: import('../../ports/ollama-api').OllamaProbe | undefined
  list: Sessions
  opener: EnvironmentOpener
  /** Sandbox-Projekte (ADR 0045). */
  sandboxes: Parameters<typeof routeSandbox>[1]
  language: AppLanguage
  claudeReady: ClaudeReady
  /** Die Einstellungen der App (app-rahmen/50). */
  settings: Settings
  /** Der MCP-Endpunkt (mcp-server/03). */
  mcpEndpoint: Parameters<typeof routeMcpEndpoint>[1] & Pick<import('../../mcp-endpoint').McpEndpoint, 'mount'>
  /** Die Anordnung der Felder je Umgebung (app-rahmen/43). */
  /** Die Wahl der rechten Seitenleiste je Umgebung (native-agent-sessions/53). */
  /** Das Protokoll des Prozesses (architecture/80). */
  log: FolderLog
  /** Die Zeile `start` im Protokoll (performance/03). */
  startReport: StartReporter
  /** Der Tray der App (app-rahmen/81); `refresh`, wenn sich ein Abschnitt einer Erweiterung ändert. */
  tray: { available(): boolean; refresh(): void }
  /** Die Wächter des Autopilots je Ordner (always-on-agents/04). */
  autopilot: Autopilot
  /** Die Gäste des Kerns (erweiterungen/30): Browser-Tabs der Chat-Vorschau; das Studio meldet sich an (36). */
  guests: Pick<PreviewGuests, 'register' | 'studio' | 'isChat'> & Partial<Pick<PreviewGuests, 'activeMarking'>>
  /** Minimaps eigene Werkzeuge für Ollama: Das Studio bietet seines an, solange es läuft (erweiterungen/36). */
  localTools: { offerStudio(calls: StudioToolCalls): Disposable }
  /** Die Arbeitsstände je Projekt (M15, Ticket 49). */
  workContexts: WorkContexts
  /** Der optionale lokale MCP-Zugang der Arbeitsstände (M15, Ticket 69). */
  workContextMcp: McpAccess
  /**
   * Die Regeln der Antworten der Werkzeuge „extensions“ (erweiterungen/17, 32); `events_since` liest mit dem Katalog
   * zur Laufzeit nach (architecture/126). Grants und Pipe gehören der Erweiterungs-Entwicklung.
   */
  extensionToolAnswers: Pick<ExtensionToolAnswers, 'answer' | 'folderOf' | 'keyOf' | 'connectEvents'>
  /** Ob die App gerade endet (`quitFlow`). */
  quitting(): boolean
  /** Die Ports, die nur Erweiterungen brauchen (`AppParts.pluginPorts`, erweiterungen/05). */
  ports: PluginPorts & import('../../pull-requests').PrParts['ports']
  /** Der Behälter für die Beiträge der Erweiterungen zu Diensten des Kerns (erweiterungen/05). */
  contributions?: CoreContributions
  /** Die Fähigkeiten des Kerns mit ihren Anbietern (erweiterungen/26), etwa die Zustellung für den Workflow. */
  capabilities?: Pick<Capabilities, 'add' | 'get' | 'all'>
  /**
   * Die Anbieter von Werkzeugsätzen für Sessions (`session-tools`, erweiterungen/32 und 36), aus dem Register der
   * Fähigkeiten. Start, Inbox und Autopilot lesen nur diese.
   */
  sessionTools: SessionToolsRegister
}

function sessionRouteParts(
  parts: RouteDependencies,
  setupAllowed: ReturnType<typeof setupPolicy>
): NewSessionRouteDependencies {
  return {
    ...parts,
    holdBackground: parts.list?.holdBackground,
    chatAllowed: setupAllowed,
    terminalAllowed: parts.policy?.terminal,
    // Der Server `minimap-interactions` für Starts aus dem Dialog im Terminal und Hintergrund (Q96).
    interactionsTool: parts.contributions?.interactionSessions
  }
}
/** Meldet alle Routen an. Der Abbau meldet sie wieder ab (architecture/64). */
export function routeAll(
  router: AppRouter,
  parts: RouteDependencies,
  traces: TracePorts,
  gitMain: Parameters<typeof mainPlugins>[1]
): Disposable {
  const { platform, claudeStatus, data, pty, terminals, sessions } = parts
  const { files, watcher, registry, system, reviewProfile, appFiles, list, log, scopes } = parts
  const { scopeOf } = scopes
  const setupAllowed = setupPolicy(parts)
  const checkout = { nativeSessions: parts.nativeSessions }
  const newSessionParts = sessionRouteParts(parts, setupAllowed)
  const shellParts = {
    platform,
    terminals,
    registry,
    files,
    scopeOf,
    worktrees: parts.worktrees,
    direct: { ...parts, ...checkout },
    pathPlatform: pathPlatformFor(platform.id)
  }
  const jobs = scheduledChecks(parts)
  // Was Worktrees hält, mit einer laufenden Vorbereitung: für die Erweiterungen Git und Worktrees (architecture/130).
  const worktreeHolds = worktreeHoldChecks({
    prepareAgain: parts.worktrees.prepareAgain,
    sessions: list,
    terminals,
    stop: sessions.stop
  })
  // Was die Kern-Erweiterungen aus dem Zusammenbau bekommen; fehlt eine, bleibt der Rest unberührt. Die Routen von
  // Git meldet die feste Erweiterung Git an (architecture/130).
  // Inbox und Worktrees brauchen nur Dateifakten. Index und Schreibzugänge
  // bleiben bei der festen Git-Erweiterung.
  const gitFiles: Pick<GitFiles, 'kind' | 'readText'> = {
    kind: (path) => parts.gitFiles.kind(path),
    readText: (path) => parts.gitFiles.readText(path)
  }
  // Der Dienst der Assistenten (erweiterungen/31): für den Workflow-Assistenten und die Assistenten des Studios.
  const assistants = assistantsOf(parts)
  const pluginParts = {
    ...parts,
    gitFiles,
    worktreeHolds,
    setupAllowed,
    assistants: { ...assistants, providers: parts.providers, policy: parts.policy }
  }
  // Der Katalog eigener Ereignisse der Erweiterungen: Senden und Nachlesen (erweiterungen/16).
  const extensionEvents = extensionEventsOf(parts, registry)
  // Vor dem Abschalten einer Kern-Erweiterung: Felder aller Fenster, dann ihre laufende Arbeit (erweiterungen/08).
  const switchOff = createSwitchOff({ ...parts, dialog: system.dialog })
  // Die Eingreifer vor Lauf und Aufgabe (architecture/136): erst die Kern-Erweiterungen, dann die Nutzer-Erweiterungen
  // im Erweiterungs-Host.
  const { contributions, capabilities, settings, coreApi, extensionHost } = parts
  const interceptors = createInterceptors(() => extensionHost.interceptors?.() ?? [], extensionHost.checksReady)
  // Was zum Katalog zur Laufzeit gehört: nichts einer abgeschalteten Erweiterung (architecture/123, erweiterungen/16).
  const accepted = (event: CoreEvent) => extensionEvents.accepts(event) && pluginEvents.accepts(event)
  // Nachlesen wie eine Verbindung (architecture/124, 129); erst nach dem Zusammenbau gerufen, wenn der Katalog steht.
  const since = (cursor: EventId) => Promise.resolve().then(() => parts.eventJournal.since(cursor, accepted))
  // Die Routen der Kern-Erweiterungen, je eine in ihrem Bereich (erweiterungen/03), mit dem Schalter der Liste (07).
  const plugins = switchMainPlugins(mainPlugins(traces, gitMain), router, pluginParts, log, {
    contributions,
    capabilities,
    settings,
    coreApi,
    interceptors,
    trackActivity: parts.trackActivity,
    events: parts.ownEvents,
    ...(parts.localEvents && { feed: { on: parts.localEvents.on, since } })
  })
  // Ereignisse der Kern-Erweiterungen gehören zum Katalog, solange sie laufen (architecture/123).
  const pluginEvents = pluginEventCatalog(plugins.running)
  // `events_since` für Agenten liest mit demselben Katalog (architecture/126).
  connectExtensionEvents(parts, accepted)
  // Auslöser und Warteknoten der Workflows hören auf den Strom und lesen nach wie eine Verbindung (architecture/129).
  const feed = parts.localEvents && { every: parts.localEvents.every, since, accepts: accepted }
  const runRoutes = routeWorkflowRuns(router, { ...parts, feed, interceptors })
  // Bibliothek und Einrichtung schreiben Skill-Ordner in einer Warteschlange je Projekt.
  const projectWrites = createSerially()
  return disposeAll(
    [
      plugins,
      routeApp(router, { ...parts, claude: claudeStatus, shell: system.shell, switchOff, plugins }),
      routeProjectMap(router, { ...parts, since }, plugins.running),
      routeClipboard(router, system.clipboard, registry, log),
      routeCosts(router, costRequestsOf(parts), parts.registry),
      routeEnvironments(router, parts.opener, log),
      routeEvents(router, parts.liveEvents, parts.eventJournal, {
        environmentOf: (sender) => registry.environmentOf(sender)?.path,
        accepts: accepted,
        refusal: pluginEvents.refusal
      }),
      routeExtensionEvents(router, extensionEvents),
      // Die API v1 der Erweiterungen, für Fenster und Erweiterungs-Host (erweiterungen/09).
      routeExtensionApi(router, extensionApiParts(parts)),
      routeUserExtensions(router, parts.userExtensions, registry, parts.extensionHost),
      routeExtensionHost(router, parts.extensionHost),
      jobs,
      routeNative(
        router,
        parts.nativeSessions,
        registry,
        scopeOf,
        chatTerminal(newSessionParts, shellParts),
        jobs,
        parts.preview,
        parts.extensions,
        {
          profile: appFiles.file('remote-control'),
          registry,
          list,
          terminals,
          permitted: parts.policy?.terminal ?? (() => false),
          host: parts.remote
        },
        // Erst beim Versand: Die Route meldet sich auch ohne Bestand der Arbeitsstände an.
        { prepare: (item, draft) => parts.workContexts.gate.prepare(item, draft) },
        { prepare: (item, draft) => parts.workContexts.sourceGate.prepare(item, draft) }
      ),
      ...routeProviderSection(router, parts, registry, scopeOf, system.dialog, list?.invalidateSessionMetadata),
      routeNewSession(router, { ...newSessionParts, checkout }),
      routeExplorer(router, {
        host: platform.id,
        files,
        watcher,
        registry,
        system,
        menus: parts.menus,
        claudeReady: parts.claudeReady.ready,
        scopeOf,
        explorers: parts.explorers,
        log
      }),
      routePreview(router, {
        imageNetwork: parts.imageNetwork,
        settings: parts.settings,
        editor: parts.editor,
        host: platform.id,
        files,
        registry,
        system,
        scopeOf,
        previews: parts.previews,
        log
      }),
      routeWorkflowAssistant(router, assistants),
      routeSearch(router, files, registry, scopeOf, log, parts.searches, parts.texts),
      runRoutes,
      routeWorkflows(router, files, registry, projectWrites),
      routeWorkflowImport(router, parts),
      routeWorkflow(router, {
        returnSources: {
          // Der Port `Git` erst bei der Frage gelesen, wie jede Abhängigkeit der Routen (architecture/134).
          get git() {
            return parts.git.workflow
          },
          get trees() {
            return reviewTreesOf(parts.git)
          },
          get review() {
            return parts.git.review
          },
          sessions: (root) => list.environmentSessions(root)
        },
        reviewBusy: runRoutes.reviewBusy,
        automaticReview: parts.automaticReview,
        // Bei jeder Frage neu gelesen: Ohne Anbieter gilt der Ordner des Fensters (erweiterungen/27).
        reviewThreads: () => parts.capabilities?.get('review-threads'),
        files,
        board: parts.board,
        images: parts.images,
        reviewProfile,
        workflows: parts.workflows,
        boardConfig: parts.boardConfig,
        costProfile: parts.costProfile,
        appFiles,
        registry,
        shell: system.shell,
        previews: parts.previews,
        scopeOf,
        pathPlatform: pathPlatformFor(platform.id),
        log
      }),
      routeSandbox(router, parts.sandboxes, parts.opener, registry),
      routeSetup(router, {
        files,
        settings: parts.settings,
        appFiles,
        registry,
        log,
        setupAllowed: parts.policy?.setup,
        skillWrites: projectWrites
      }),
      routeSettings(router, parts.settings),
      routeImports(router, parts.imports, registry, scopeOf, system.dialog),
      routeMcpEndpoint(router, parts.mcpEndpoint),
      routeMcpProject(router, { files, registry, port: () => parts.settings.get('mcpEndpointPort') }),
      routeEnvironmentFile(router, { environmentFile: parts.environmentFile, registry }),
      routeRecent(router, parts.recentItems, files, registry, log),
      ...routeWorkContextAreas(router, parts),
      routeAutopilot(router, parts.autopilot, registry, prAutomation(parts)),
      routeTerminal(router, {
        data,
        sessions: list,
        registry,
        terminals,
        scopes,
        log,
        pty,
        terminalAllowed: parts.policy?.attach
      }),
      routeShell(router, shellParts),
      routeSessions(router, {
        ...sessions,
        checkout,
        resume: { ...sessions?.resume, terminalAllowed: parts.policy?.terminal, holdBackground: list?.holdBackground },
        quit: parts.quit,
        list,
        registry,
        terminals,
        menus: parts.menus,
        scopes,
        log
      }),
      // Der Bereich `browser.*` bleibt Kern: Die Chat-Vorschau nutzt ihn ohne Studio (erweiterungen/30).
      routeBrowser(router, parts.guests.studio, registry, parts.guests.activeMarking)
    ],
    log
  )
}
