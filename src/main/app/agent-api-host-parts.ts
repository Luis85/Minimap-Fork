import { fileDeviceJournal } from '../adapters/device-journal'
import { realpathSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { FIRST_ACCOUNT } from '../../shared/accounts/account'
import type { AppFiles } from '../host'
import type { CliCalls } from '../ports/agent-cli'
import type { ClaudeProcess } from '../ports/claude-cli'
import type { HostPlatform, PlatformId } from '../ports/host-platform'
import {
  noEndpointVariables,
  withAgentEnvironment,
  withPrintSessionTokens,
  type SessionVariables
} from '../mcp-endpoint'
import { accountPlatform } from '../adapters/claude-account'
import { nativeClaudeProvider } from '../adapters/claude-native'
import { nodeClientTokenFile } from '../adapters/app-data/client-token-file'
import { nodeCertificateFile } from '../adapters/app-data/certificate-file'
import { nodeDeviceFile } from '../adapters/app-data/device-file'
import { fileGrantJournal } from '../adapters/grant-journal'
import { serverStart, toolConfigFiles } from '../adapters/studio-tool/host'
import { seesDisplay, socketListens } from '../adapters/platform/unix-sockets'
import { coreWindows } from '../adapters/agent-api-door/client'
import { agentDoorHost, agentDoorOptions } from '../adapters/agent-api-door/host'
import { electronDialog } from '../adapters/electron/dialog'
import { windowOfPage } from '../adapters/electron/windows'
import { electronWindowCapture } from '../adapters/electron/window-capture'
import { AGENT_DOOR_FILE } from '../../shared/agent-api/door-frames'
import { sha256OfText } from '../adapters/node-hash'
import { remoteProfileId } from '../ports/remote-control'
import type { AppParts, ClaudeTurnParts } from './app-parts'
import { tokensWithServer } from './session-servers'
import { claudeAgentCli } from '../adapters/platform/agent-cli'
import { createCliCalls, type ReadBranches } from '../cli-calls'

/** Die Plattform mit Token je Session für `claude -p`, wenn der Zusammenbau Tokens vergibt (agenten-zugriff/15). */
function withSessionTokensOf<P extends Pick<ClaudeProcess, 'printClaude'>>(platform: P, tokens?: SessionVariables): P {
  return tokens ? withPrintSessionTokens(platform, tokens) : platform
}

function canonicalPathNow(path: string): string | undefined {
  try {
    return realpathSync.native(path)
  } catch {
    return undefined
  }
}

/** Die Teile der Agenten-API auf dem echten System (agenten-zugriff/07, 11, 15): Tokens, Tür, Blick und Server. */
export function agentApiHostParts(
  system: PlatformId,
  mainEntry: string
): Pick<
  AppParts,
  | 'canonicalPath'
  | 'canonicalPathNow'
  | 'clientTokenFile'
  | 'grantJournalFile'
  | 'deviceFile'
  | 'deviceJournal'
  | 'certificateFile'
  | 'servedPairing'
  | 'agentDoorHost'
  | 'runningCore'
  | 'windowCapture'
  | 'agentApiServer'
  | 'sessionServerFiles'
> {
  return {
    canonicalPath: (path) => realpath(path).catch(() => undefined),
    canonicalPathNow,
    // Die Client-Tokens fremder Clients (agenten-zugriff/15): nur Hashes, unter den Nutzerdaten.
    clientTokenFile: (appFiles: AppFiles) => nodeClientTokenFile(appFiles.file('agent-api', 'clients.json')),
    grantJournalFile: (appFiles: AppFiles) => fileGrantJournal(appFiles.file('agent-api')),
    deviceJournal: (appFiles, log) => fileDeviceJournal(appFiles.file('agent-api'), Date.now, log),
    // Bis agenten-zugriff/59 lag der Bestand im Ordner des Kontos, je Profil unter dem Prüfwert seiner Kennung.
    deviceFile: (appFiles: AppFiles) =>
      nodeDeviceFile(
        appFiles.file('agent-api', 'devices.json'),
        join(homedir(), '.minimap-remote', `${sha256OfText(remoteProfileId(appFiles.file('remote-control')))}.json`)
      ),
    certificateFile: (appFiles: AppFiles) => nodeCertificateFile(appFiles.file('agent-api', 'remote-certificate.json')),
    // Neben Zertifikat und Schlüssel des Servers (`servedRemote`); bis zum Umzug lag sein Bestand dort wie der der App.
    servedPairing: (appFiles: AppFiles) => ({
      devices: nodeDeviceFile(
        appFiles.file('remote-server', 'devices.json'),
        appFiles.file('remote-server', `${sha256OfText(remoteProfileId(appFiles.file('remote-control')))}.json`)
      ),
      journal: fileGrantJournal(appFiles.file('remote-server', 'grants')),
      certificate: nodeCertificateFile(appFiles.file('remote-server', 'certificate.json'))
    }),
    agentDoorHost: (appFiles, id, windowless = false) =>
      agentDoorHost({ ...agentDoorOptions(appFiles.file(...AGENT_DOOR_FILE), id), windowless }),
    ...(system === 'linux' && {
      runningCore: {
        windows: (userData) => coreWindows(join(userData, ...AGENT_DOOR_FILE), socketListens),
        seesDisplay: () => seesDisplay(),
        tell: electronDialog(windowOfPage).fatal
      }
    }),
    windowCapture: electronWindowCapture(),
    // Der Server `minimap` für eigene Sessions (agenten-zugriff/11): das Programm der App über stdio, eigenes Profil.
    agentApiServer: (appFiles) =>
      serverStart(
        {
          folder: appFiles.file('agent-api', 'server'),
          packaged: appFiles.info().packaged,
          system,
          execPath: process.execPath,
          entry: mainEntry
        },
        'minimap'
      ),
    // Der Ordner heißt wie bei `minimap-interactions`: Deren Sessions nennen Pfade darin (agenten-zugriff/28).
    sessionServerFiles: (appFiles) => toolConfigFiles(appFiles.file('interactions-tool'))
  }
}

/** Die Plattform eines weiteren Kontos mit seinem Ordner; ohne Konto die der App. */
const placeOf = (platform: HostPlatform, account: ClaudeTurnParts['account']) =>
  account ? { ...accountPlatform(platform, account.folder), instanceId: account.id } : platform

/** Der Startdienst des Kontos (mehrere-konten/04); ohne Angabe der des ersten. */
const boundTo = (plain: CliCalls, accounts: ClaudeTurnParts['accounts'], account: ClaudeTurnParts['account']) =>
  accounts ? accounts.calls(plain, account ? account.id : FIRST_ACCOUNT.id) : plain

/**
 * Claude nativ: Ein Turn mit dem Server `minimap` bekommt dazu sein Token je Session (agenten-zugriff/15), sonst keins.
 * Den Aufruf der Turns setzt der Startdienst zusammen (cli-aufrufe/02); er startet über dieselbe Plattform.
 * `branches`: Branch und Basis für Vorlagenvariablen in den Zusätzen (cli-aufrufe/35).
 */
export function nativeClaudeOn(
  platform: HostPlatform,
  files: Parameters<typeof nativeClaudeProvider>[2],
  branches?: ReadBranches
): NonNullable<AppParts['native']['claude']> {
  return (owners, environment = noEndpointVariables, turns = {}) => {
    const { sessionTokens, agentApi, promptText, stored, programs, accounts, account, log } = turns
    const printing = withSessionTokensOf(
      withAgentEnvironment(placeOf(platform, account), environment),
      sessionTokens && agentApi && tokensWithServer(sessionTokens, agentApi)
    )
    const plain = createCliCalls(claudeAgentCli(printing), stored, branches, programs)
    const calls = boundTo(plain, accounts, account)
    return nativeClaudeProvider(printing, undefined, turns.files ?? files, owners, agentApi, calls, promptText, log)
  }
}
