/**
 * Die echten Bausteine für `compose`: Plattform des laufenden Systems, CLI, Agent SDK,
 * Dateien von Claude Code und der Umgebung, der Wächter (chokidar), die Textsuche (ripgrep), PTY, App-Daten, Fenster, Menüs und
 * Aufzeichnung, Dialoge, Shell und Zwischenablage von Electron, dazu die Hülle der App (`hostShell`).
 * Nur hier werden Adapter für den Zusammenbau gewählt (architecture/92).
 */
import { safeStorage } from 'electron'
import { workflowHttp } from '../adapters/node-https/workflow-http'
import { electronWorkflowCipher } from '../adapters/electron/workflow-cipher'
import { inboxTray } from '../adapters/electron/inbox-tray'
import { notifyInbox } from '../adapters/electron/inbox-notice'
import { inboxHost } from '../adapters/app-data/inbox-host'
import { imageNetwork } from '../adapters/node-https/image'
import { inboxJournal } from '../adapters/app-data/inbox-journal'
import { studioCaptures } from '../adapters/app-data/studio-captures'
import { createAppData } from '../adapters/app-data'
import { claudeCli } from '../adapters/claude-cli'
import { claudeProvider, claudeTurnSettings } from '../adapters/claude-provider'
import { geminiProvider } from '../adapters/gemini-provider'
import { nativeClaudeProvider } from '../adapters/claude-native'
import { nativeInventory } from '../adapters/node-files/native-inventory'
import { nativeExtensions } from '../adapters/extensions'
import { codexProvider } from '../adapters/electron/codex-provider'
import { checkoutOwners } from '../adapters/checkout-owners'
import { codexTerminal, resolveCodex } from '../adapters/codex/terminal'
import { electronAppShell } from '../adapters/electron/app-shell'
import { electronBrowserHost } from '../adapters/electron/browser-host'
import { createSourcePolicy } from '../adapters/electron/guest-policy'
import { createDenyProxy } from '../adapters/electron/guest-proxy'
import { createInteractionStore } from '../adapters/app-data/interaction-store'
import { createInteractionPolicy } from '../adapters/electron/interaction-policy'
import { interactionPackages, packageFiles } from '../adapters/node-files/interaction-packages'
import { interactionsToolHost } from '../adapters/interactions-mcp/host'
import { electronClipboard } from '../adapters/electron/clipboard'
import { electronDialog } from '../adapters/electron/dialog'
import { electronDiagnostics } from '../adapters/electron/diagnostics'
import { electronMenuHost } from '../adapters/electron/menus'
import { electronShell } from '../adapters/electron/shell'
import { electronWindowHost, windowOfPage } from '../adapters/electron/windows'
import { claudeData } from '../adapters/claude-data'
import { fileWatcher } from '../adapters/chokidar/file-watcher'
import { gitCliOn } from '../adapters/git-cli/git-cli'
import { nativeIndex } from '../adapters/git-cli/native-index'
import { nodeGitFiles } from '../adapters/node-files/git-files'
import { environmentFiles } from '../adapters/node-files/text-files'
import { unixPty } from '../adapters/node-pty/unix'
import { jobObjectAddon, windowsPty } from '../adapters/node-pty/win32/pty'
import { platform as systemPlatform } from '../adapters/platform'
import { withRequiredGit } from '../adapters/platform/required-git'
import { setupShellOn } from '../adapters/setup-shell/setup-shell'
import { studioToolHost } from '../adapters/studio-tool/host'
import { ripgrepTextSearch } from '../adapters/ripgrep/text-search'
import type { AppIpcEvent } from '../ipc/sender'
import { installMenu } from '../menu'
import type { AppShell } from '../ports/app-shell'
import type { HostPlatform } from '../ports/host-platform'
import { createWindows } from '../windows'
import type { AppParts } from './compose'

/**
 * `platform`: das System, nach dem sich CLI, Dateien von Claude Code und PTY
 * richten. Der E2E-Einstieg gibt einen Ersatz (`tests/fakes/platform.ts`).
 */
export function hostParts(host: HostPlatform = systemPlatform): AppParts {
  const platform = withRequiredGit(host)
  const executable = (file?: string) => resolveCodex(platform.id, file)
  return {
    platform,
    resolveCodex: executable,
    ...(platform.id === 'win32' &&
      process.arch === 'x64' && {
        directTerminal: (settings) => codexTerminal(settings, executable, () => platform.shellTerminal().env)
      }),
    imageNetwork,
    files: environmentFiles,
    browserHost: (log, consoleLine) =>
      electronBrowserHost({
        log,
        ...(consoleLine && { consoleLine }),
        policy: createSourcePolicy({ files: environmentFiles, proxy: createDenyProxy() })
      }),
    // Die Interaktionsseiten (agent-driven-interactions/02–04): Speicher, eigener Gast-Host, eigene Pipe.
    interactionStore: (appData, sameEnvironment) => createInteractionStore(appData, Date.now, sameEnvironment),
    interactionGuests: (log, proposals) =>
      electronBrowserHost({
        log,
        policy: createInteractionPolicy({ files: packageFiles, proxy: createDenyProxy(), proposals })
      }),
    interactionPackages: (appFiles) => interactionPackages(appFiles.file('interaction-packages')),
    interactionsTool: (appFiles) =>
      interactionsToolHost({
        folder: appFiles.file('interactions-tool'),
        packaged: appFiles.info().packaged,
        system: platform.id,
        execPath: process.execPath
      }),
    watcher: fileWatcher,
    textSearch: ripgrepTextSearch,
    inboxJournal,
    inboxHost,
    notifyInbox,
    inboxTray,
    gitFiles: nodeGitFiles,
    gitCli: gitCliOn(platform),
    setupShell: setupShellOn(platform),
    // Unter Windows laufen alle Terminals im PTY-Helfer (`adapters/node-pty/win32/`),
    // unter macOS und Linux im Hauptprozess.
    pty: (log, appFiles) =>
      platform.id === 'win32'
        ? windowsPty(log, jobObjectAddon({ packaged: appFiles.info().packaged, bundled: appFiles.bundled }))
        : unixPty(log),
    appData: createAppData,
    native: {
      inventory: nativeInventory(platform, environmentFiles),
      extensions: nativeExtensions(platform, environmentFiles),
      index: nativeIndex(platform),
      owners: (appFiles) => checkoutOwners(appFiles.file('checkout-writers'), nodeGitFiles),
      codex: (appFiles, owners) => codexProvider(platform.id, appFiles.file('codex'), appFiles.info().version, owners),
      claude: (owners, interactions) =>
        nativeClaudeProvider(platform, undefined, environmentFiles, owners, interactions)
    },
    workflowHttp,
    workflowCipher: electronWorkflowCipher(safeStorage, platform.id),
    windows: (parts) =>
      createWindows(
        electronWindowHost({ host: parts.host, packaged: parts.appFiles.info().packaged, log: parts.log }),
        parts
      ),
    menus: electronMenuHost(platform.id),
    menu: installMenu,
    diagnostics: electronDiagnostics,
    // Die Quellpolicy der Gäste (S9): eigenes Schema für Projekt-HTML, abweisender Proxy (design-studio/11).
    captureStore: studioCaptures,
    // Das Studio-Werkzeug `report_result` (design-studio/24): Pipe und Dateien für `--mcp-config`.
    studioTool: (appFiles) =>
      studioToolHost({
        folder: appFiles.file('studio-tool'),
        packaged: appFiles.info().packaged,
        system: platform.id,
        execPath: process.execPath
      }),
    logged: (log) => {
      const data = claudeData(platform, log, fileWatcher)
      const claude = claudeProvider(platform, claudeCli(platform), data, claudeTurnSettings(platform))
      const gemini = geminiProvider(platform, fileWatcher)
      return {
        agentProvider: claude,
        additionalProviders: [gemini],
        sessionPreferences: data,
        dialog: electronDialog(windowOfPage),
        shell: electronShell,
        clipboard: electronClipboard(log)
      }
    }
  }
}

/** Die Hülle der App von Electron (architecture/64). */
export const hostShell: AppShell<AppIpcEvent> = electronAppShell
