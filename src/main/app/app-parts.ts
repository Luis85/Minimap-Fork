import type { Profile } from '../ports/profile'
import type { PathPlatform } from '../../shared/path-containment'
import type { AutopilotLocks } from '../ports/autopilot-locks'
import type { CheckoutOwners } from '../ports/checkout-owners'
import type { UnattendedStart } from '../autopilot'
import type { WorkflowHttp } from '../ports/workflow-http'
import type { WorkflowCipher } from '../ports/workflow-cipher'
import type { AppFiles, SystemHost } from '../host'
import type { AppWindows, WindowParts } from '../windows'
import type { StartClock } from '../diagnostics'
import type { ProviderInstance } from '../ports/provider-instance'
import type { OllamaProbe } from '../ports/ollama-api'
import type { LocalToolSources } from '../ports/local-tools'
import type { OpenedSettings } from '../settings'
import type { MenuParts } from '../menu'
import type { Diagnostics } from '../ports/diagnostics'
import type { TextSearch } from '../ports/text-search'
import type { MarkdownSource } from '../ports/markdown-source'
import type { ImportPlanner } from '../ports/import-planner'
import type { PluginPorts } from '../ipc/plugins'
import type { AppTray } from '../ports/app-tray'
import type { ToolConfigFiles } from '../ports/studio-tool'
import type { AppCommands, MenuHost } from '../ports/menu-host'
import type { NativeIndex } from '../ports/native-index'
import type { ExtensionHostAppParts } from './extension-host-parts'
import type { CoreConnectionIpc } from '../adapters/electron/core-connection'
import type { McpTokenFile } from '../ports/mcp-endpoint'
import type { McpEndpointHostParts } from './mcp-endpoint-parts'
import type { InventoryReader } from '../ports/native-inventory'
import type { FolderFactsReader } from '../ports/native-folder-facts'
import type { NativeExtensions } from '../ports/native-extensions'
import type { NativeAgentProvider } from '../ports/native-agent-provider'
import type { ImageNetwork } from '../ports/image-network'
import type { CostParts } from '../costs'
import type { CostBookNeeds } from './cost-parts'
import type { EventJournal } from '../ports/event-journal'
import type { AgentProvider, AgentSessions } from '../ports/agent-provider'
import type { SessionPreferences } from '../ports/claude-data'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { FileWatcher, WatchInventory } from '../ports/file-watcher'
import type { GitAdapters } from '../ports/git-adapters'
import type { GitHubClient } from '../ports/github-client'
import type { HostPlatform } from '../ports/host-platform'
import type { Logger } from '../ports/logger'
import type { FolderData } from '../ports/folder-data'
import type { InstanceLock } from '../ports/instance-lock'
import type { SandboxFolders } from '../ports/sandbox-folders'
import type { SandboxGit } from '../ports/sandbox-git'
import type { PtyPort } from '../ports/pty'
import type { ImportParts } from '../outside-file-sync'
import type { BrowserHost } from '../ports/browser-host'
import type { Disposable } from '../ports/disposable'
import type { WorkContextStore } from '../ports/work-context-store'
import type { WorkContextMcpHost } from '../ports/work-context-mcp'
import type { EnvReading, EnvValues } from '../../shared/env-catalog'
import type { AbsolutePath } from '../../shared/brands'
import type { EndpointVariables, SessionVariables } from '../mcp-endpoint'
import type {
  CodexAgentApi,
  SessionAgentApi,
  SessionServerCommand,
  TerminalServerFor
} from '../../shared/agent-api/session-server'
import type { PlatformId } from '../ports/host-platform'
import type { AgentDoorHost } from '../ports/agent-api-door'
import type { WindowCapture } from '../ports/window-capture'
import type { ClientTokenFile } from '../ports/client-tokens'
import type { CertificateFile } from '../ports/certificate-file'
import type { DeviceFile } from '../ports/devices'
import type { GrantJournalFile } from '../ports/grant-journal'
import type { ClientTokens } from '../agent-api'
import type { Prompts } from '../prompts'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { CallPreparation } from '../cli-calls'
import type { AccountPlace, AgentPrograms, CallPrograms, ClaudeAccounts, CliCalls } from '../ports/agent-cli'
import type { StoredOverrides } from '../../shared/cli-calls/types'

/** Was der Hauptprozess von außen bekommt. */
/** Was die Turns von Claude nativ über die Werkzeuge der CLI hinaus bekommen. */
export interface ClaudeTurnParts {
  /** Die Dateien des Projekts für seine Skills; sie kennen Minimaps Datenordner (agenten-zugriff/65). */
  files?: EnvironmentFiles | undefined
  /**
   * Das Token je Session für die Turns, die `agentApi` (den Server `minimap` über stdin, agenten-zugriff/27)
   * bekommen (agenten-zugriff/15).
   */
  sessionTokens?: SessionVariables | undefined
  agentApi?: SessionAgentApi | undefined
  /** Die Prompttexte in der Sprache der App (cli-aufrufe/42), aus `LoggedParts`. */
  promptText?: PromptTextOf | undefined
  /** Die gespeicherten Abweichungen je Weg (cli-aufrufe/08); der Startdienst legt sie über jeden Start. */
  stored?: StoredOverrides | undefined
  /** Der Startdienst je Konto (mehrere-konten/04), aus `LoggedParts`. */
  accounts?: ClaudeAccounts | undefined
  /** Das weitere Konto, für das der Anbieter entsteht; ohne es das erste. */
  account?: AccountPlace | undefined
  /** Die eine Programmsuche (cli-aufrufe/48): Ein gewähltes Programm gilt für jeden Turn. */
  programs?: CallPrograms | undefined
  /** Warum der Ausgang eines Laufs offen blieb (remote-control/223). */
  log?: Pick<Logger, 'warn'> | undefined
}

export interface AppParts {
  runtimeInventory?: (
    read: ReturnType<typeof import('../page/runtime-inventory').createRuntimeInventory>['read']
  ) => void
  /** Die Gastseiten der Chat-Vorschau und der Browser-Tabs (Port `BrowserHost`, design-studio/09, erweiterungen/30). */
  browserHost(log: Pick<Logger, 'error'>, consoleLine?: (tabId: string, line: string) => void): BrowserHost
  autopilotLocks?(directory: string): AutopilotLocks
  workflowHttp?: WorkflowHttp
  /**
   * Die Ports des Workflows, wie sie die Routen nehmen: Verschlüsselung der Geheimnisse, dazu Quelle
   * (nur lesend) sowie Übersicht und Plan außerhalb der Ereignisschleife eines Imports (workflow-board/60).
   */
  workflowPorts: { workflowCipher?: WorkflowCipher; markdownSource: MarkdownSource; importPlanner: ImportPlanner }
  /** Die automatische Programmsuche je Anbieter und die Proben `--version` und `--help` (cli-aufrufe/07, 49); den Rest hält `ProgramLookup`. */
  agentPrograms(appFiles: Pick<AppFiles, 'file'>): AgentPrograms
  /** `calls`: Der Startdienst bereitet den Aufruf des Terminals vor (cli-aufrufe/52). */
  directTerminal?: (
    settings: () => { enabled: boolean },
    calls: CallPreparation,
    server?: TerminalServerFor
  ) => NonNullable<ProviderInstance['terminal']>
  /** Codex für Agenten-Turns der Inbox (agent-inbox/17), mit der Anmeldung der CLI; ohne: Codex nimmt keine an. */
  codexAgent?: (
    calls: CallPreparation,
    promptText: import('../../shared/prompts/text-of').PromptTextOf | undefined,
    appFiles: AppFiles
  ) => Required<Pick<AgentProvider, 'authStatus' | 'turns'>>
  imports?: (root: string) => ImportParts
  imageNetwork: ImageNetwork
  /** Der Ordner eines Kontos: auflösen, ansehen, leer anlegen, sonst nichts (mehrere-konten/02). */
  accountFolders: import('../ports/account-folders').AccountFolders
  /**
   * Das lokale Kostenbuch (kosten/05) über den Verbrauch aus den Transkripten von Claude Code (kosten/02,
   * `cost-parts.ts`); App-Daten und Worktrees gibt der Zusammenbau.
   */
  costs(needs: CostBookNeeds): CostParts
  platform: HostPlatform
  /**
   * Der Startdienst über `claude` der Plattform, ohne Endpunkt der Agenten: Menü, Start im Terminal, Commit-Vorschlag
   * und Kontingent. Er entsteht einmal, mit den gespeicherten Abweichungen je Weg (cli-aufrufe/08, 45) und der einen
   * Programmsuche (cli-aufrufe/48).
   */
  claudeCalls(stored: StoredOverrides, programs?: CallPrograms): CliCalls
  github: GitHubClient
  /** Übergebene Pull Requests für den Autopiloten (remote-control/24). */
  handedPulls?: import('../ports/handed-pulls').HandedPulls | undefined
  /**
   * `calls`: der Startdienst aus `claudeCalls`; Codex und `agy` nehmen daraus den vorbereiteten Aufruf (cli-aufrufe/52),
   * Claude den des ersten Kontos.
   */
  accountQuotas?: (calls: CliCalls) => import('../ports/account-quota').AccountQuota[]
  /** Das Kontingent eines weiteren Kontos von Claude (mehrere-konten/09), im Ordner des Kontos gelesen. */
  furtherQuota?: (id: string, calls: CliCalls) => import('../ports/account-quota').AccountQuota
  files: EnvironmentFiles
  /** Wohin ein Pfad führt, für die Regel des Datenordners (agenten-zugriff/65). */
  realPlaces: import('../ports/real-places').RealPlaces
  /** Der eine Wächter der App: Explorer, Board und die Dateien von Claude Code (architecture/91). */
  watcher: FileWatcher
  watchInventory?: WatchInventory
  textSearch: TextSearch
  /** Die Dateien des Git-Ordners; daraus und aus `gitCli` baut die Erweiterung Git den Port `Git` (architecture/134). */
  gitFiles: GitAdapters['gitFiles']
  /** `git` aus dem PATH, nur mit den Befehlen aus ADR 0016 und 0017; nur für den Port `Git`. */
  gitCli: GitAdapters['gitCli']
  /** Ordner und Repository der Sandbox-Projekte (ADR 0048). */
  sandbox: {
    folders: SandboxFolders
    git: SandboxGit
    /** Minimaps eigene Daten zu einem Ordner, der verschwindet. */
    data(file: AppFiles['file'], log: Logger, paths: PathPlatform): FolderData
    /** Die Sperre einer laufenden Instanz an dieser Datei. */
    lock(file: AbsolutePath): InstanceLock
  }
  /** Die Shell für die Befehle, die einen neuen Worktree vorbereiten (worktree-management/06). */
  setupShell: GitAdapters['setupShell']
  /**
   * Die Terminals: unter Windows im PTY-Helfer, sonst im Hauptprozess. Startet
   * nichts von selbst, erst mit `warmUp` oder dem ersten Terminal.
   */
  pty(log: Logger, appFiles: AppFiles): PtyPort
  /** Die Dateien der App im Ordner `userData`; den Ordner kennt erst die Hülle. */
  profile(file: AppFiles['file'], log: Logger, paths: PathPlatform): Profile
  /** Die Einstellungsschicht über demselben Ordner (app-rahmen/120). */
  settingsLayer(
    file: AppFiles['file'],
    log: Logger,
    paths: PathPlatform,
    events: import('../settings').SettingsEvents
  ): import('../settings').ProfileSettingsBase
  /** Der private Bestand der Arbeitsstände im Ordner `userData` (M15, Ticket 49). */
  workContexts(file: AppFiles['file']): WorkContextStore
  /** Pipe und Dateien des optionalen MCP-Zugangs (M15, Ticket 69); ohne bleibt der Textweg. */
  workContextMcp?(appFiles: AppFiles): WorkContextMcpHost
  /** Das Journal der Ereignisse im Ordner `userData/events` (erweiterungen/15). */
  eventJournal(folder: AbsolutePath, log: Logger['error']): EventJournal
  /** Der MCP-Endpunkt (mcp-server/03): HTTP-Host auf 127.0.0.1 und die Token-Datei unter den Nutzerdaten. */
  mcpEndpoint(appFiles: AppFiles): McpEndpointHostParts
  /** Die Datei der Client-Tokens fremder Clients unter den Nutzerdaten (agenten-zugriff/15). */
  clientTokenFile(appFiles: AppFiles): ClientTokenFile
  /** Die Dateien des Journals der Erteilungen unter den Nutzerdaten (agenten-zugriff/45). */
  grantJournalFile(appFiles: AppFiles): GrantJournalFile
  /** Der Bestand der gekoppelten Geräte von Remote Control im Profil (agenten-zugriff/59). */
  deviceJournal(appFiles: AppFiles, log: Pick<Logger, 'warn'>): import('../ports/device-journal').DeviceJournal
  deviceFile(appFiles: AppFiles): DeviceFile
  /** Der Fingerabdruck des Zertifikats, mit dem Remote Control zuletzt lief (agenten-zugriff/63). */
  certificateFile(appFiles: AppFiles): CertificateFile
  /** Die eigenen Dateien der Kopplung zu `minimap serve --remote`, im Ordner seines Servers (remote-control/147). */
  servedPairing?(appFiles: AppFiles): import('../device-sessions').ServedPairingFiles
  /** Das Geheimnis dieses Rechners für die Namen der Journale der Minimap-Agenten (agents-actors-and-personas/71). */
  agentJournalKey(appFiles: AppFiles): McpTokenFile
  /** Die lokale Tür der Agenten-API für die CLI (agenten-zugriff/16): Pipe oder Socket, Adresse unter den Nutzerdaten. */
  agentDoorHost(appFiles: AppFiles, system: PlatformId, windowless?: boolean): AgentDoorHost
  /** Lässt Starts mit demselben Profil einzeln durch `run`, während sie die Einzelinstanz anfordern. */
  startTurn?<Result>(userData: string, run: () => Result): Result
  /** Nur unter Linux: was ein Start der App über den Kern erfährt, der ihr Profil schon hält (`second-start.ts`). */
  runningCore?: {
    /** Kann er Fenster öffnen? `undefined`: Seine Tür ist noch zu. Synchron, denn Electron öffnet gleich die Anzeige. */
    windows(userData: string): 'any' | 'none' | undefined
    /** Antwortet die Anzeige dieses Starts? Ohne beendet Electron ihn, sobald es sie öffnet. */
    seesDisplay(): boolean
    /** Sagt es dem Nutzer am Bildschirm, erst nach „bereit“. */
    tell(message: string, detail: string): void
  }
  /** Die Aufnahme eines Fensters für den Blick der Agenten-API (agenten-zugriff/09); speichert nichts. */
  windowCapture: WindowCapture
  /** Wie Claude nativ und Codex den Server `minimap` für eigene Sessions starten (agenten-zugriff/11); ohne: nicht. */
  agentApiServer?(appFiles: AppFiles): SessionServerCommand
  native: {
    remote?: import('../ports/remote-control').RemoteControl
    /** Der Server zu `minimap serve --remote`, mit eigenem Port; `folder`: sein Zertifikat und seine Geräte (remote-control/147). */
    servedRemote?(folder: string): import('../ports/remote-control').RemoteControl
    /** Der Draft-PR einer Idee vom Handy (remote-control/22). */
    ideaPublish?: import('../ports/idea-publish').IdeaPublish | undefined
    workPublish?: import('../ports/work-publish').WorkPublish | undefined
    index?: NativeIndex
    inventory?: InventoryReader
    /** Repository und Gedächtnis des Arbeitsordners einer Session (native-agent-sessions/57). */
    folderFacts?: FolderFactsReader
    extensions?: NativeExtensions
    owners?(appFiles: AppFiles): CheckoutOwners
    /** `environment`: die Variablen des MCP-Endpunkts für die Prozesse, die der Anbieter startet (mcp-server/03). */
    codex(
      appFiles: AppFiles,
      /** Der Startdienst: Er bereitet App Server und Proben vor (cli-aufrufe/52). */
      calls: CallPreparation,
      owners?: CheckoutOwners,
      environment?: EndpointVariables,
      agentApi?: CodexAgentApi
    ): NativeAgentProvider & Disposable
    /** `turns`: was die Turns über die Werkzeuge der CLI hinaus bekommen (`ClaudeTurnParts`). */
    claude?(
      owners?: CheckoutOwners,
      environment?: EndpointVariables,
      turns?: ClaudeTurnParts
    ): NativeAgentProvider & Disposable
  }
  /** Die Fenster der App (`windows/windows.ts` über den Port `WindowHost`). */
  windows(parts: WindowParts, headless?: boolean): AppWindows
  /** Das native Menü und die Kontextmenüs (Port `MenuHost`, architecture/93). */
  menus: MenuHost
  /** Das Menü der App (`menu/menu.ts`); der Abbau nimmt seine Zuhörer ab. */
  menu(parts: MenuParts): Disposable & AppCommands
  /** Die Performance-Aufzeichnung im Ordner `diagnostics` der App-Daten (Port `Diagnostics`). */
  diagnostics(appFiles: Pick<AppFiles, 'file' | 'info'>, log: Pick<Logger, 'error'>): Diagnostics
  /**
   * Die Ports, die nur Erweiterungen brauchen, je Port aus den `Parts` ihres Haupt-Teils (erweiterungen/05); der
   * Zusammenbau reicht sie durch, ohne sie zu kennen. Systemmonitor: `processMetrics` (Prozesse von Electron,
   * systemmonitor/01) und `systemProcesses` (Zeile „Claude Code“, systemmonitor/03); Inbox: `inboxJournal`,
   * `inboxHost` und `systemNotice` (erweiterungen/08).
   */
  // Die Sicherung beim Entfernen und der Autopilot brauchen den Git-Port auch ohne PR-Oberfläche.
  pluginPorts: PluginPorts & import('../pull-requests').PrParts['ports']
  /** Der Pfad in kanonischer Form (realpath), ohne ihn `undefined`: So vergleichen die Tokens je Session Ordner. */
  canonicalPath(path: string): Promise<string | undefined>
  /** Dasselbe sofort, für die Zuordnung eines Ordners zu seiner Umgebung (`environmentOfRun`). */
  canonicalPathNow(path: string): string | undefined
  /** Die Dateien für `--mcp-config` der Sessions aus `claude --bg` mit dem Server `minimap` (agenten-zugriff/27). */
  sessionServerFiles?(appFiles: AppFiles): ToolConfigFiles
  /** Der eine Tray der App (ADR 0025); Erweiterungen liefern ihm Abschnitte zu (erweiterungen/05). */
  appTray?: AppTray
  /** Der Erweiterungs-Host-Prozess für Haupt-Teile von Nutzer-Erweiterungen (erweiterungen/12); ohne ihn läuft keiner. */
  extensionHost?: ExtensionHostAppParts
  /**
   * Die Verbindung der Kern-Erweiterungen im Prozess für ihre API v1 (erweiterungen/19); ohne sie scheitert erst eine
   * Kern-Erweiterung, die `api` nutzt.
   */
  coreConnection?: CoreConnectionIpc
  /**
   * Die Teile, die ins Protokoll schreiben. Den Ordner der Protokolle kennt erst
   * die Hülle; `compose` legt das Protokoll an und baut damit diese Teile (architecture/80). `environment`: die
   * Variablen des MCP-Endpunkts für die Turns ohne Terminal (mcp-server/03, Q9). `appFiles`: die Ordner der App,
   * etwa für die Kontextdateien von Ollama (ollama-integration/06). `settings`: die Einstellungen, erst beim Aufruf
   * gefragt, etwa für Port und `num_ctx` je Modell von Ollama (ollama-integration/09); fehlt, gelten die Vorgaben.
   * `localTools`: Minimaps eigene Werkzeuge (Erweiterungen, Studio) für die Schleife von Ollama, erst bei einem
   * Lauf gefragt, denn sie entstehen nach diesen Teilen (ollama-integration/10). `prompts`: die Prompttexte in der
   * Sprache der App für die Agenten-Turns (cli-aufrufe/17) und den Systemprompt von Ollama (cli-aufrufe/21), erst beim
   * Turn gefragt; fehlt, gelten die englischen Vorgaben.
   */
  logged(
    log: Logger,
    environment?: EndpointVariables,
    appFiles?: Pick<AppFiles, 'file'>,
    settings?: () => Pick<OpenedSettings, 'get' | 'ollamaServers' | 'credentialFiles'>,
    localTools?: () => LocalToolSources,
    prompts?: () => Pick<Prompts, 'filled'>,
    /** Das Programm je Anbieter aus der einen Programmsuche (cli-aufrufe/07), erst beim Start gefragt. */
    programs?: CallPrograms,
    /** Die gespeicherten Abweichungen je Weg (cli-aufrufe/08), erst beim Start gefragt. */
    stored?: StoredOverrides
  ): LoggedParts
  /** Die Uhr für die Zeile `start`; nur Tests geben eine andere (performance/03). */
  startClock?: StartClock
  /** Nur für den E2E-Einstieg. */
  exposeUnattendedStart?: (start: UnattendedStart) => void
  /** Nur für den E2E-Einstieg: Client-Tokens anlegen und widerrufen (agenten-zugriff/15). */
  exposeClientTokens?: (tokens: Pick<ClientTokens, 'create' | 'revoke'>) => void
  /** Die Variablen `MINIMAP_*`, einmal am Start gelesen (architecture/119); fehlt: keine Zeile im Protokoll. */
  env?: EnvReading
  /** Das Update, das der Dienst beim Entwickeln vormerkt (remote-control/121); ohne ihn fehlt es. */
  updateRequest?: import('../ports/app-update').UpdateRequest | undefined
  /** Die Freigabe zu `minimap serve --remote`, nur in Tests; sonst entsteht sie mit den Routen. */
  serveShare?: import('../ports/served-share').ServeShare | undefined
  /** `MINIMAP_LANGUAGE`, bei jeder Frage gelesen: Die E2E-Suite ändert sie im laufenden Prozess (`shared/env-catalog.ts`). */
  fixedLanguage?: () => EnvValues['MINIMAP_LANGUAGE']
}

/** Claude für ein Konto: Sessions und Turns in seinem Ordner, dazu seine Einstellungen (mehrere-konten/04). */
export type AccountAgent = AgentProvider & {
  sessions: AgentSessions
  preferences: SessionPreferences
  /** Ob der Ordner eines weiteren Kontos rechtzeitig antwortet (`shared/accounts/folder-answer.ts`). */
  answers?(): Promise<boolean>
  /** Beendet, was nur diesem Konto dient, etwa seinen Worker (mehrere-konten/03). */
  dispose?(): void
}

/** Was `AppParts.logged` mit dem Protokoll baut. */
interface LoggedParts extends SystemHost {
  /** Der Startdienst je Konto (mehrere-konten/04); `composeAccounts` verbindet ihn mit dem Register. */
  accounts: ClaudeAccounts
  agentProvider: AgentProvider & { sessions: AgentSessions }
  /** Derselbe Anbieter für ein weiteres Konto (mehrere-konten/04): Sessions und Turns in dessen Ordner. */
  accountAgent?(account: AccountPlace): AccountAgent
  additionalProviders?: readonly ProviderInstance[]
  sessionPreferences: SessionPreferences
  /** Zustand und Modelle von Ollama für die Einstellungen (ollama-integration/09); fehlt: „nicht installiert“. */
  ollama?: OllamaProbe
  /** Gespräche und MCP-Server der Schleife von Ollama (ollama-integration/11); ihr Abbau mit der App beendet sie. */
  localServers?: Disposable
  /** Die Prompttexte in der Sprache der App mit Bausteinen (cli-aufrufe/42), für Teile, die erst danach entstehen. */
  promptText?: PromptTextOf | undefined
}
