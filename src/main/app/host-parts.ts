/**
 * Die echten Bausteine für `compose`: Plattform des laufenden Systems, CLI, Agent SDK,
 * Dateien von Claude Code und der Umgebung, der Wächter (chokidar), die Textsuche (ripgrep), PTY, App-Daten, Fenster, Menüs und
 * Aufzeichnung, Dialoge, Shell und Zwischenablage von Electron, dazu die Hülle der App (`hostShell`).
 * Nur hier werden Adapter für den Zusammenbau gewählt (architecture/92).
 */
import { join } from 'node:path'
import { safeStorage } from 'electron'
import { workflowHttp } from '../adapters/node-https/workflow-http'
import { electronWorkflowCipher } from '../adapters/electron/workflow-cipher'
import { appTray } from '../adapters/electron/app-tray'
import { statusNotifierWatched } from '../adapters/platform/status-notifier'
import { showSystemNotice } from '../adapters/electron/system-notice'
import { inboxHost } from '../adapters/app-data/inbox-host'
import { inboxHttpServer } from '../adapters/inbox-stdio/http-server'
import { imageNetwork } from '../adapters/node-https/image'
import { inboxJournal } from '../adapters/app-data/inbox-journal'
import { fileEventJournal } from '../adapters/event-journal'
import { studioCaptures } from '../adapters/app-data/studio-captures'
import { createAppData } from '../adapters/app-data'
import { createSqliteWorkContexts } from '../adapters/sqlite/work-contexts'
import { workContextMcpHost } from '../adapters/work-context-mcp/host'
import { claudeCli } from '../adapters/claude-cli'
import { claudeProvider, claudeTurnSettings } from '../adapters/claude-provider'
import { geminiProvider } from '../adapters/gemini-provider'
import { ollamaOn } from '../adapters/ollama'
import { mcpClients } from '../adapters/mcp-client'
import { createToolRegistry, foreignServers, minimapTools, ownTools, type ForeignServers } from '../local-agent'
import type { Disposable } from '../ports/disposable'
import type { SessionId } from '../../shared/brands'
import type { LocalToolSources, ToolRun } from '../ports/local-tools'
import { nativeClaudeProvider } from '../adapters/claude-native'
import { claudeAgentCli } from '../adapters/platform/agent-cli'
import { createCliCalls, withStoredOverrides, type ReadBranches } from '../cli-calls'
import { readBranchAndBase } from '../sessions'
import type { StoredOverrides } from '../../shared/cli-calls/types'
import { accountQuotas } from '../adapters/quota'
import { nativeInventory } from '../adapters/node-files/native-inventory'
import { nativeExtensions } from '../adapters/extensions'
import { codexProvider } from '../adapters/electron/codex-provider'
import { checkoutOwners } from '../adapters/checkout-owners'
import { codexTerminal, terminalProgram } from '../adapters/codex/terminal'
import { agentPrograms } from '../adapters/agent-programs'
import { electronAppShell } from '../adapters/electron/app-shell'
import { electronHostSpawn, extensionHostIpc } from '../adapters/electron/extension-host-port'
import { relaunchApp } from '../adapters/electron/relaunch'
import { electronBrowserHost } from '../adapters/electron/browser-host'
import { createSourcePolicy } from '../adapters/electron/guest-policy'
import { createDenyProxy } from '../adapters/electron/guest-proxy'
import { electronClipboard } from '../adapters/electron/clipboard'
import { electronDialog } from '../adapters/electron/dialog'
import { electronDiagnostics } from '../adapters/electron/diagnostics'
import { electronProcessMetrics } from '../adapters/electron/process-metrics'
import { electronMenuHost } from '../adapters/electron/menus'
import { electronShell } from '../adapters/electron/shell'
import { electronWindowHost, windowOfPage } from '../adapters/electron/windows'
import { claudeData, usageTranscripts } from '../adapters/claude-data'
import { fileWatcher } from '../adapters/chokidar/file-watcher'
import { gitCliOn } from '../adapters/git-cli/git-cli'
import { nativeIndex } from '../adapters/git-cli/native-index'
import { nodeGitFiles } from '../adapters/node-files/git-files'
import { environmentFiles } from '../adapters/node-files/text-files'
import { nodeMarkdownSource } from '../adapters/node-files/markdown-source'
import { createImportPlanner } from '../adapters/import-planner'
import {
  listProcesses,
  noSystemProcesses,
  psSystemProcesses,
  sharedProcessList,
  type SharedProcessList
} from '../adapters/node-pty/process-list'
import type { SystemProcesses } from '../ports/system-processes'
import { unixPty } from '../adapters/node-pty/unix'
import { jobObjectAddon, windowsPty } from '../adapters/node-pty/win32/pty'
import { platform as systemPlatform } from '../adapters/platform'
import { withRequiredGit } from '../adapters/platform/required-git'
import { setupShellOn } from '../adapters/setup-shell/setup-shell'
import { extensionToolsHost } from '../adapters/extension-tools/host'
import { extensionToolsHttpServer } from '../adapters/extension-tools/http-server'
import { extensionToolsInProcess } from '../adapters/extension-tools/in-process'
import { nodeMcpHttpHost } from '../adapters/mcp-http/http-host'
import { nodeMcpTokenFile } from '../adapters/mcp-http/token-file'
import { mcpTokenPath } from './mcp-endpoint-parts'
import {
  noEndpointVariables,
  withAgentEnvironment,
  withPrintSessionTokens,
  type SessionVariables
} from '../mcp-endpoint'
import { nodeClientTokenFile } from '../adapters/app-data/client-token-file'
import type { ClaudeProcess } from '../ports/claude-cli'
import type { LocateProgram } from '../ports/agent-cli'
import { serverCommand, studioToolHost } from '../adapters/studio-tool/host'
import { ripgrepTextSearch } from '../adapters/ripgrep/text-search'
import type { AppIpcEvent } from '../ipc/sender'
import { installMenu } from '../menu'
import type { AppShell } from '../ports/app-shell'
import type { AppTray } from '../ports/app-tray'
import type { HostPlatform, PlatformId } from '../ports/host-platform'
import { createWindows } from '../windows'
import { ollamaMcpServers, ollamaSettings } from '../settings'
import type { AppParts } from './app-parts'
import { agentDoorHost, agentDoorOptions } from '../adapters/agent-api-door/host'
import { electronWindowCapture } from '../adapters/electron/window-capture'
import { AGENT_DOOR_FILE } from '../../shared/agent-api/door-frames'
import { costParts } from './cost-parts'
import { tokensWithServer } from './session-servers'
import { envValue, readEnv } from '../../shared/env-catalog'
import { SAFE_MODE_SWITCH } from '../../shared/extension-api/host-process'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { PromptTextId } from '../../shared/prompts/texts/ids'

/**
 * `platform`: das System, nach dem sich CLI, Dateien von Claude Code und PTY
 * richten. Der E2E-Einstieg gibt einen Ersatz (`tests/fakes/platform.ts`).
 */
/** Die Plattform mit Token je Session für `claude -p`, wenn der Zusammenbau Tokens vergibt (agenten-zugriff/15). */
function withSessionTokensOf<P extends Pick<ClaudeProcess, 'printClaude'>>(platform: P, tokens?: SessionVariables): P {
  return tokens ? withPrintSessionTokens(platform, tokens) : platform
}

export function hostParts(host: HostPlatform = systemPlatform): AppParts {
  const platform = withRequiredGit(host)
  // Das Hauptbündel neben `extension-host.js`: Beim Entwickeln startet Electron damit die MCP-Prozesse (P1-9).
  const mainEntry = join(import.meta.dirname, 'index.js')
  const processList = sharedProcessList(listProcesses)
  // Branch und Basis für Vorlagenvariablen in den Zusätzen jedes Wegs (cli-aufrufe/35, Q26).
  const branches: ReadBranches = (cwd) => readBranchAndBase(gitCliOn(platform), cwd)
  const claudeCalls = createCliCalls(claudeAgentCli(platform), undefined, branches)
  return {
    platform,
    claudeCalls,
    // Der Katalog der Umgebungsvariablen (architecture/119): hier am Rand gelesen, `compose` schreibt die Befunde ins Protokoll.
    env: readEnv(process.env),
    fixedLanguage: () => envValue(process.env, 'MINIMAP_LANGUAGE'),
    agentPrograms: agentPrograms(platform),
    ...directTerminalOn(platform),
    ...(host === systemPlatform && {
      accountQuotas: (locate: LocateProgram, stored?: StoredOverrides) =>
        accountQuotas(locate, platform.id, withStoredOverrides(claudeCalls, stored), stored)
    }),
    imageNetwork,
    costs: (needs) => costParts({ usageTranscripts: usageTranscripts(() => platform.claudeDir()), platform }, needs),
    files: environmentFiles,
    browserHost: (log, consoleLine) =>
      electronBrowserHost({
        log,
        ...(consoleLine && { consoleLine }),
        policy: createSourcePolicy({ files: environmentFiles, proxy: createDenyProxy() })
      }),
    watcher: fileWatcher,
    textSearch: ripgrepTextSearch,
    appTray: trayOn(platform.id),
    gitFiles: nodeGitFiles,
    gitCli: gitCliOn(platform),
    setupShell: setupShellOn(platform),
    pty: ptyOn(platform.id, processList),
    appData: createAppData,
    workContexts: (file) => createSqliteWorkContexts(file('work-contexts.sqlite')),
    // Der optionale MCP-Zugang (M15, Ticket 69): Pipe und Dateien erst nach ausdrücklicher Aktivierung.
    workContextMcp: (appFiles) =>
      workContextMcpHost({
        folder: appFiles.file('work-context-mcp'),
        packaged: appFiles.info().packaged,
        system: platform.id,
        execPath: process.execPath,
        entry: mainEntry
      }),
    eventJournal: (folder, log) => fileEventJournal({ folder, log }),
    // Der MCP-Endpunkt (mcp-server/03): ab Werk aus; die Token-Datei liegt unter den Nutzerdaten.
    mcpEndpoint: (appFiles) => ({ http: nodeMcpHttpHost(), tokenFile: nodeMcpTokenFile(mcpTokenPath(appFiles)) }),
    // Die Client-Tokens fremder Clients (agenten-zugriff/15): nur Hashes, unter den Nutzerdaten.
    clientTokenFile: (appFiles) => nodeClientTokenFile(appFiles.file('agent-api', 'clients.json')),
    agentDoorHost: (appFiles, system) => agentDoorHost(agentDoorOptions(appFiles.file(...AGENT_DOOR_FILE), system)),
    windowCapture: electronWindowCapture(),
    // Der Server `minimap` für eigene Sessions (agenten-zugriff/11): das Programm der App über stdio, eigenes Profil.
    agentApiServer: (appFiles) =>
      serverCommand(
        {
          folder: appFiles.file('agent-api', 'server'),
          packaged: appFiles.info().packaged,
          system: platform.id,
          execPath: process.execPath,
          entry: mainEntry
        },
        { kind: 'minimap' }
      ),
    native: {
      inventory: nativeInventory(platform, environmentFiles),
      extensions: nativeExtensions(platform, environmentFiles),
      index: nativeIndex(platform),
      owners: (appFiles) => checkoutOwners(appFiles.file('checkout-writers'), nodeGitFiles),
      codex: (appFiles, owners, environment, agentApi, locate, stored) =>
        codexProvider(
          { platform: platform.id, root: appFiles.file('codex'), version: appFiles.info().version },
          programFile(locate, 'codex'),
          owners,
          environment,
          agentApi,
          stored
        ),
      // Ein Turn mit dem Server `minimap` bekommt dazu sein Token je Session (agenten-zugriff/15), sonst keins.
      // Den Aufruf der Turns setzt der Startdienst zusammen (cli-aufrufe/02); er startet über dieselbe Plattform.
      claude: (owners, environment = noEndpointVariables, sessionTokens, agentApi, safeMode, promptText, stored) => {
        const printing = withSessionTokensOf(
          withAgentEnvironment(platform, environment),
          sessionTokens && agentApi && tokensWithServer(sessionTokens, agentApi)
        )
        const calls = createCliCalls(claudeAgentCli(printing), stored, branches)
        return nativeClaudeProvider(
          printing,
          undefined,
          environmentFiles,
          owners,
          agentApi,
          safeMode,
          calls,
          promptText
        )
      }
    },
    workflowHttp,
    workflowPorts: {
      workflowCipher: electronWorkflowCipher(safeStorage, platform.id),
      markdownSource: nodeMarkdownSource,
      importPlanner: createImportPlanner()
    },
    // Der Erweiterungs-Host-Prozess (erweiterungen/12): gebaut neben `index.js` (`mainInputs` in
    // `electron.vite.config.ts`); `--safe-mode` startet ohne ihn (Q23).
    extensionHost: {
      ipc: extensionHostIpc(electronHostSpawn(join(import.meta.dirname, 'extension-host.js'))),
      safeMode: process.argv.includes(SAFE_MODE_SWITCH),
      relaunch: relaunchApp,
      // Dieselben Werkzeuge am MCP-Endpunkt unter `/mcp/extensions` (mcp-server/04) und im Prozess für die Schleife
      // von Ollama (ollama-integration/10).
      httpServer: extensionToolsHttpServer,
      inProcess: extensionToolsInProcess,
      // Die Werkzeuge „extensions“ für Agenten (erweiterungen/17): Pipe, Dateien für `--mcp-config` unter den
      // Nutzerdaten und die Vorlage aus dem Typenpaket (erweiterungen/09).
      tools: (appFiles) =>
        extensionToolsHost({
          folder: appFiles.file('extension-tools'),
          packaged: appFiles.info().packaged,
          system: platform.id,
          execPath: process.execPath,
          entry: mainEntry,
          template: appFiles.bundled('packages', 'extension-api', 'template')
        })
    },
    windows: (parts) =>
      createWindows(
        electronWindowHost({ host: parts.host, packaged: parts.appFiles.info().packaged, log: parts.log }),
        parts
      ),
    menus: electronMenuHost(platform.id),
    menu: installMenu,
    diagnostics: electronDiagnostics,
    pluginPorts: pluginPortsOn(platform.id, processList),
    // Die Quellpolicy der Gäste (S9): eigenes Schema für Projekt-HTML, abweisender Proxy (design-studio/11).
    captureStore: studioCaptures,
    // Das Studio-Werkzeug `report_result` (design-studio/24): Pipe und Dateien für `--mcp-config`.
    studioTool: (appFiles) =>
      studioToolHost({
        folder: appFiles.file('studio-tool'),
        packaged: appFiles.info().packaged,
        system: platform.id,
        execPath: process.execPath,
        entry: mainEntry
      }),
    logged: (log, environment = noEndpointVariables, appFiles, settings, localTools, prompts, locate, stored) => {
      const data = claudeData(platform, log, fileWatcher)
      // Die Entscheidung der Turns in der Sprache der App (cli-aufrufe/17); der Dienst entsteht nach diesen Teilen.
      const { text: promptText, filled } = promptsOf(prompts)
      // Turns und Hintergrund-Sessions ohne Terminal bekommen die Variablen des MCP-Endpunkts (mcp-server/03, Q9),
      // aber kein Token je Session: Sie bekommen den Server `minimap` nicht (agenten-zugriff/15, `session-servers.ts`).
      const agents = createCliCalls(claudeAgentCli(withAgentEnvironment(platform, environment)), stored, branches)
      const claude = claudeProvider(agents, claudeCli(agents), data, claudeTurnSettings(platform), promptText)
      const findBinary = programFile(locate, 'antigravity')
      const gemini = geminiProvider(platform, fileWatcher, {
        environment,
        promptText,
        launch: (cli) => createCliCalls(cli, undefined, branches),
        findBinary,
        stored,
        branches
      })
      // Eigene MCP-Server nur aus Minimaps Einstellungen (ollama-integration/11, G12); sie enden mit der App.
      const foreign = foreignServers(mcpClientsOn(platform), settings ? ollamaMcpServers(settings) : () => [])
      const ollama = ollamaParts(platform.id, appFiles, settings, localTools, foreign, filled)
      return {
        agentProvider: claude,
        additionalProviders: [gemini, ollama.instance],
        ollama,
        localServers: localAgentEnd(ollama, foreign),
        // Die Werkzeugergebnisse an Claude (cli-aufrufe/42); die nativen Sessions entstehen erst danach.
        promptText: filled,
        sessionPreferences: data,
        dialog: electronDialog(windowOfPage),
        shell: electronShell,
        clipboard: electronClipboard(log)
      }
    }
  }
}

/** Die Prompttexte der App, roh (`text`) und mit Bausteinen (`filled`); ohne Dienst keine. */
function promptsOf(prompts: Parameters<AppParts['logged']>[5]) {
  if (!prompts) return {}
  return { text: (id: PromptTextId) => prompts().text(id), filled: (id: PromptTextId) => prompts().filled(id) }
}

/**
 * Das Ende der Schleife von Ollama mit der App: erst die Gespräche (ein Lauf endet, sein Werkzeug läuft zu Ende), dann
 * die MCP-Server, die ihre Werkzeuge noch brauchten (ollama-integration/11).
 */
export function localAgentEnd(
  ollama: { dispose(): Promise<void> },
  foreign: Pick<ForeignServers, 'dispose'>
): Disposable {
  return { dispose: () => void ollama.dispose().then(async () => foreign.dispose()) }
}

/**
 * Der MCP-Client der eigenen Server (ollama-integration/11): Unter macOS und Linux bekommen sie je Start den PATH der
 * Login-Shell, denn eine aus dem Finder gestartete App kennt nur den des Systems. Unter Windows stimmt der des Prozesses.
 */
export function mcpClientsOn(platform: Pick<HostPlatform, 'id' | 'shellVariables'>) {
  if (platform.id === 'win32') return mcpClients({})
  return mcpClients({ loginPath: () => platform.shellVariables(['PATH']).then((found) => found.PATH) })
}

/** Ollama nur als Chat (G1, ADR 0029); Port und `num_ctx` je Modell aus den Einstellungen (ollama-integration/09). */
export function ollamaParts(
  system: PlatformId,
  appFiles: { file(...parts: string[]): string } | undefined,
  settings: Parameters<typeof ollamaSettings>[0] | undefined,
  localTools: (() => LocalToolSources) | undefined,
  foreign: ForeignServers,
  /** Die Prompttexte in der Sprache der App (cli-aufrufe/21); fehlt, gelten die englischen Vorgaben. */
  promptText?: PromptTextOf
) {
  const stored = settings && ollamaSettings(settings)
  const chat = appFiles && {
    ...ollamaChatParts(appFiles, localTools, foreign),
    contextLength: stored?.contextLength,
    promptText
  }
  return ollamaOn(system, stored?.port, chat)
}

/**
 * Kontextdateien, `AGENTS.md` und die Werkzeuge der Schleife von Ollama: die eigenen (ollama-integration/05, /06),
 * Minimaps eigene MCP-Werkzeuge, die die Session gerade darf (ollama-integration/10, G12, G28), und zuletzt die
 * selbst eingetragener MCP-Server (ollama-integration/11); deren Server enden mit der Session (`ended`).
 */
function ollamaChatParts(
  appFiles: { file(...parts: string[]): string },
  localTools: (() => LocalToolSources) | undefined,
  foreign: ForeignServers
) {
  const own = ownTools({ files: environmentFiles, search: ripgrepTextSearch })
  const tools = async (run: ToolRun) =>
    createToolRegistry([...own, ...(await minimapTools(localTools?.() ?? {}, run)), ...(await foreign.tools(run))])
  const ended = (sessionId: SessionId) => void foreign.end(sessionId)
  return { folder: appFiles.file('ollama'), files: environmentFiles, tools, ended }
}

/** Unter Windows x64 startet Codex direkt im Terminal (`directTerminal`), sonst gibt es den Baustein nicht. */
export function directTerminalOn(
  platform: HostPlatform,
  arch: string = process.arch
): Pick<AppParts, 'directTerminal'> {
  if (platform.id !== 'win32' || arch !== 'x64') return {}
  return {
    directTerminal: (settings, locate, stored) =>
      codexTerminal(
        settings,
        terminalProgram(locate),
        () => platform.shellTerminal().env,
        stored,
        (cwd) => readBranchAndBase(gitCliOn(platform), cwd),
        platform.id
      )
  }
}

/** Der Pfad des Programms aus der Programmsuche (cli-aufrufe/07); ohne Suche oder ohne Fund keiner. */
function programFile(locate: LocateProgram | undefined, provider: 'codex' | 'antigravity') {
  return async () => {
    const found = await locate?.(provider)
    return found && 'file' in found ? found.file : undefined
  }
}

/** Der Tray der App; unter Linux nur mit einem StatusNotifierWatcher am Session-DBus (app-rahmen/81). */
export function trayOn(system: PlatformId): AppTray {
  return appTray(system, system === 'linux' ? () => statusNotifierWatched() : undefined)
}

/**
 * Unter Windows laufen alle Terminals im PTY-Helfer (`adapters/node-pty/win32/`),
 * unter macOS und Linux im Hauptprozess, mit dem geteilten `ps` (`tree()`).
 */
export function ptyOn(system: PlatformId, processList: SharedProcessList): AppParts['pty'] {
  if (system === 'win32')
    return (log, appFiles) =>
      windowsPty(log, jobObjectAddon({ packaged: appFiles.info().packaged, bundled: appFiles.bundled }))
  return (log) => unixPty(log, undefined, undefined, processList)
}

/** Der Systemmonitor (systemmonitor/03) liest unter macOS und Linux dasselbe `ps` wie die Terminals, unter Windows nichts. */
/**
 * Die Ports, die nur Erweiterungen brauchen (`AppParts.pluginPorts`, erweiterungen/05). Kein Objekt im Ausdruck
 * von `AppParts`: So bleibt ein Port stehen dürfen, dessen Erweiterung herausgenommen ist (keine Prüfung auf
 * überzählige Felder); er bleibt im Kern wie seine Adapter.
 */
function pluginPortsOn(system: PlatformId, processList: SharedProcessList) {
  return {
    processMetrics: electronProcessMetrics(system),
    systemProcesses: systemProcessesOn(system, processList),
    inboxJournal,
    inboxHost,
    inboxHttpServer,
    systemNotice: showSystemNotice
  }
}

export function systemProcessesOn(system: PlatformId, processList: SharedProcessList): SystemProcesses {
  return system === 'win32' ? noSystemProcesses : psSystemProcesses(processList)
}

/** Die Hülle der App von Electron (architecture/64). */
export const hostShell: AppShell<AppIpcEvent> = electronAppShell
