/**
 * Was der Zusammenbau den Routen gibt (`app/compose.ts`), aus `all.ts` gezogen, damit beide unter der Grenze der
 * Zeilen bleiben; jede Route nimmt sich ihren Teil.
 */
import type { NativeExtensions } from '../../ports/native-extensions'
import type { CliCalls } from '../../ports/agent-cli'
import type { AppFiles, SystemHost } from '../../host'
import type { BrowserStudio, ChatPreview } from '../../browser'
import type { CheckApprovals, StudioTool } from '../../studio'
import type { ExplorerWatch, FileSearch, PreviewWatch, TextSearches } from '../../explorer'
import type { BranchWatch, GitCheckoutWatch, SetupApprovals, WorktreePreparation, Worktrees } from '../../git'
import type { ClaudeReady, ClaudeStatusKeeper, ProviderStatusKeeper } from '../../claude-check'
import type { AppLanguage } from '../../i18n'
import type { EnvironmentFile, EnvironmentOpener } from '../../environment'
import type { AppData } from '../../ports/app-data'
import type { ClaudeCli } from '../../ports/claude-cli'
import type { ClaudeData } from '../../ports/claude-data'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { FileWatcher } from '../../ports/file-watcher'
import type { GitCli } from '../../ports/git-cli'
import type { GitFiles } from '../../ports/git-files'
import type { HostPlatform } from '../../ports/host-platform'
import type { AppCommands, MenuHost } from '../../ports/menu-host'
import type { FolderLog, StartReporter } from '../../diagnostics'
import type { PtyPort } from '../../ports/pty'
import type { WindowRegistry } from '../../ports/window-registry'
import type { NativeSessions, Sessions } from '../../sessions'
import type { Settings } from '../../settings'
import type { Board } from '../../workflow'
import type { Autopilot } from '../../autopilot'
import type { LayoutStore, Leave, RightSidebarStore, WorkspaceLibraryStore } from '../../windows'
import type { Quit } from '../../quit'
import type { ImageResources } from '../../page/image-resources'
import type { ConnectionScopes } from '../../page/connection-scope'
import type { Terminals } from '../../terminal'
import type { AgentProvider } from '../../ports/agent-provider'
import type { PluginPorts } from '../plugins'
import type { PluginContributions } from '../plugins/contributions'
import type { ExtensionTools } from '../plugins/extension-tools'
import type { ProviderRegistry, ProviderPolicy, ProviderPreferencesPort } from '../../providers'
import type { McpAccess, WorkContexts } from '../../work-contexts'
import type { UserExtensions } from '../plugins/user-extensions'
import type { LiveEvents, OwnEventSink } from '../../page/event-sink'
import type { EventJournal } from '../../ports/event-journal'
import type { AppWindowShell } from './app'
import type { WorktreeRouteParts } from './git'
import type { WorktreeManagementParts } from './worktrees'
import type { NewSessionRouteDependencies } from './new-session'
import type { SessionsDependencies } from './sessions'
import type { routeMcpEndpoint } from './mcp-endpoint'
import type { AgentAccessDependencies } from './agent-access'
import type { ClientTokensDependencies } from './client-tokens'
import type { AgentDoorDependencies } from './agent-door'
import type { WorkflowParts } from './workflow'
import type { RunActors } from './workflow-runs'
import type { ImportSources } from './workflow-import'
import type { HostRoutes } from './user-extensions'
import type { routeExtensionHost } from './extension-host'

/**
 * Was der Zusammenbau den Routen gibt (`app/compose.ts`); jede Route nimmt sich ihren Teil.
 * `ImportSources`: Quelle und Planer von „Anforderungen importieren“ (workflow-board/60).
 */
export interface RouteDependencies
  extends ImportSources, AgentAccessDependencies, ClientTokensDependencies, AgentDoorDependencies {
  /** Die Abos der Ereignisse des Katalogs je Verbindung (erweiterungen/14). */
  liveEvents: Pick<LiveEvents, 'subscribe' | 'ack'>
  /** Das Journal der Ereignisse zum Nachlesen (erweiterungen/15). */
  eventJournal: Pick<EventJournal, 'since'>
  /** Der Sink für eigene Ereignisse der Erweiterungen (erweiterungen/16). */
  ownEvents: OwnEventSink
  /** Der Lader der Nutzer-Erweiterungen (erweiterungen/10), mit dem Entwicklermodus (erweiterungen/13). */
  userExtensions: Pick<
    UserExtensions,
    'list' | 'trust' | 'revokeTrust' | 'keyOf' | 'manifestOf' | 'readyManifests' | 'development'
  >
  /** Die Aufsicht über den Erweiterungs-Host-Prozess und der Neustart der App (erweiterungen/12). */
  extensionHost: HostRoutes & Parameters<typeof routeExtensionHost>[1]
  extensions?: NativeExtensions | undefined
  preview: ChatPreview
  workflowActors?: RunActors | undefined
  workflowCipher?: import('../../ports/workflow-cipher').WorkflowCipher | undefined
  platform: HostPlatform
  /** Der Startdienst über `claude` (cli-aufrufe/03): Start im Terminal und Commit-Vorschlag. */
  claudeCalls: CliCalls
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
  imageNetwork: import('../../ports/image-network').ImageNetwork
  /** Kostenbuch (kosten/05) und Preise (kosten/03) für die Ansicht „Kosten“ (kosten/06). */
  costs: import('../../costs').CostParts
  gitFiles: GitFiles
  /** `git` für den Zustand des Checkouts (ADR 0017). */
  gitCli: GitCli
  /** Die Worktrees der Umgebungen (worktree-management/08), auch für die Erweiterung Worktrees (erweiterungen/08). */
  worktrees: WorktreeRouteParts['worktrees'] &
    WorktreeManagementParts['worktrees'] &
    Pick<
      Worktrees,
      | 'reserveShellFolder'
      | 'reserveWorktreeShell'
      | 'create'
      | 'form'
      | 'locationFolderOf'
      | 'noteUsed'
      | 'ticketWorktree'
      | 'viewsOf'
    > &
    Pick<WorktreePreparation, 'expectsSetup'>
  /** Die Zustimmungen zur Vorbereitung je Ordner (Q34), zum Sehen und Entziehen (worktree-management/19). */
  setupApprovals: Pick<SetupApprovals, 'commandsOf' | 'revoke'>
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
  branches: BranchWatch
  checkouts: GitCheckoutWatch
  system: SystemHost
  /** Kontextmenüs (Port `MenuHost`, architecture/93). */
  menus: MenuHost
  appData: AppData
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
  language: AppLanguage
  /** Die Prompttexte in der Sprache der App (cli-aufrufe/15, 17): derselbe Dienst wie für die Wege, die sie nehmen. */
  prompts: import('../../prompts').Prompts
  /** Die Abweichungen je Weg der CLI-Aufrufe (cli-aufrufe/08). */
  callOverrides: import('../../cli-calls').CliCallOverrides
  /** Das Programm je Anbieter (cli-aufrufe/07, 10): gewählt und geprüft, sonst automatisch. */
  programs: import('../../cli-calls').ProgramLookup
  claudeReady: ClaudeReady
  /** Die Einstellungen der App (app-rahmen/50). */
  settings: Settings
  /** Der MCP-Endpunkt (mcp-server/03). */
  mcpEndpoint: Parameters<typeof routeMcpEndpoint>[1] & Pick<import('../../mcp-endpoint').McpEndpoint, 'mount'>
  /** Die Anordnung der Felder je Umgebung (app-rahmen/43). */
  layouts: LayoutStore
  /** Die Wahl der rechten Seitenleiste je Umgebung (native-agent-sessions/53). */
  rightSidebars: RightSidebarStore
  workspaceLibrary: WorkspaceLibraryStore
  /** Das Protokoll des Prozesses (architecture/80). */
  log: FolderLog
  /** Die Zeile `start` im Protokoll (performance/03). */
  startReport: StartReporter
  /** Der Tray der App (app-rahmen/81); `refresh`, wenn sich ein Abschnitt einer Erweiterung ändert. */
  tray: { available(): boolean; refresh(): void }
  /** Die Wächter des Autopilots je Ordner (always-on-agents/04). */
  autopilot: Autopilot
  /** Die Browser-Tabs des Studios (design-studio/09). */
  browser: BrowserStudio
  /** Das Studio-Werkzeug `report_result` (design-studio/24) mit den Prüftab-Freigaben (design-studio/20). */
  studioTool: StudioTool & { checks: Pick<CheckApprovals, 'state' | 'approve' | 'revoke'> }
  /** Die Arbeitsstände je Projekt (M15, Ticket 49). */
  workContexts: WorkContexts
  /** Der optionale lokale MCP-Zugang der Arbeitsstände (M15, Ticket 69). */
  workContextMcp: McpAccess
  /** Der Werkzeugsatz „extensions“ für Sessions, die eine Erweiterung bauen (erweiterungen/17). */
  extensionTools?: Pick<ExtensionTools, 'start'>
  /** Die Ports, die nur Erweiterungen brauchen (`AppParts.pluginPorts`, erweiterungen/05). */
  ports: PluginPorts
  /**
   * Der Behälter für die Beiträge der Erweiterungen zu Diensten des Kerns (erweiterungen/05), dazu die Zustellung
   * für den Workflow (erweiterungen/18).
   */
  contributions?: Pick<PluginContributions, 'add' | 'agentDelivery' | 'runningWorkOf' | 'reviewInbox' | 'ownSessions'>
}
