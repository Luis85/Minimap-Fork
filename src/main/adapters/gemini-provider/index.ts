/**
 * Adapter „GeminiProvider“ (`id: 'gemini'`):
 * Verbindet `agy`-CLI-Abfragen (Auth, Modelle, Version) und passives Auslesen lokaler
 * Konversationen/Transkripte unter `~/.gemini/antigravity-cli/` als `AgentProvider`.
 */
import { homedir } from 'node:os'
import { failureOf } from '../../../shared/failure'
import type { AgentProvider, AgentSessions, AgentTurns, SessionResult } from '../../ports/agent-provider'
import type { DesktopArchive, SessionMetadata } from '../../ports/agent-session-data'
import type { FileWatcher } from '../../ports/file-watcher'
import type { HostPlatform } from '../../ports/host-platform'
import { createGeminiCli, defaultGeminiDataDir, findAgyBinary, type GeminiCliDeps, type GeminiModel } from './cli'
import { listGeminiSessions } from './conversations'
import { createGeminiDirectTerminal, listGeminiAgents } from './interactive'
import { watchGeminiTranscripts } from './transcript'
import { geminiTurns, type GeminiPrintRunner } from './turns'

export type { GeminiCliDeps, GeminiModel } from './cli'
export type { GeminiPrintOptions, GeminiPrintResult, GeminiPrintRunner } from './turns'

export interface GeminiProviderDeps extends GeminiCliDeps {
  print?: GeminiPrintRunner | undefined
}

export interface GeminiProvider extends AgentProvider {
  readonly id: 'gemini'
  readonly sessions: AgentSessions
  readonly turns: AgentTurns
  listModels(): Promise<GeminiModel[]>
}

const NOT_SUPPORTED_FAILURE = {
  ok: false as const,
  failure: {
    kind: 'cli-failed' as const,
    message: 'Interaktive Gemini-Sessions werden in dieser Stufe noch nicht über diesen Pfad gestartet.'
  }
}

async function fromSession<T>(run: () => Promise<T>): Promise<SessionResult<T>> {
  try {
    return { ok: true, value: await run() }
  } catch (error) {
    return { ok: false, failure: failureOf(error) }
  }
}

const EMPTY_DESKTOP_ARCHIVE: DesktopArchive = {
  isArchived: () => false,
  close: () => {}
}

export function geminiProvider(
  platform: Pick<HostPlatform, 'id' | 'shellVariables'>,
  watcher: FileWatcher,
  deps: GeminiProviderDeps = {}
): GeminiProvider {
  const cli = createGeminiCli(platform, deps)
  const home = deps.homeDir ?? homedir
  const resolveBinary = deps.findBinary ?? (() => findAgyBinary(platform, home()))
  const resolveDataDir = deps.dataDir ?? (() => defaultGeminiDataDir(home()))
  const turns = geminiTurns({
    findBinary: resolveBinary,
    authStatus: () => cli.authStatus(),
    print: deps.print
  })

  const loadSessions = () => listGeminiSessions(resolveDataDir(), () => cli.listConversationsRaw())

  const metadata: SessionMetadata = {
    async getSessionInfo(sessionId) {
      const sessions = await loadSessions()
      return sessions.find((session) => session.sessionId === sessionId)
    },
    // Zurückhaltend gegenüber agy: niemals schreibend in agy-Dateien oder settings.json eingreifen.
    renameSession: async () => undefined,
    archiveSession: async () => undefined,
    watchTranscripts: (changed) => watchGeminiTranscripts(resolveDataDir(), watcher, changed),
    watchJobs: async () => ({ close: () => {} }),
    watchDesktopArchive: async () => EMPTY_DESKTOP_ARCHIVE,
    readHostApp: async () => undefined,
    startedSessionId: async () => undefined,
    liveJobAttachId: async () => undefined
  }

  return {
    id: 'gemini',
    authStatus: () => cli.authStatus(),
    listModels: () => cli.listModels(),
    turns,
    sessions: {
      directTerminal: createGeminiDirectTerminal(() => cli.resolveBinary(), resolveDataDir, platform.id),
      listAgents: () => fromSession(() => listGeminiAgents(resolveDataDir(), () => cli.listConversationsRaw())),
      startInBackground: async () => NOT_SUPPORTED_FAILURE,
      resumeInBackground: async () => NOT_SUPPORTED_FAILURE,
      attach: () => NOT_SUPPORTED_FAILURE,
      stop: async () => NOT_SUPPORTED_FAILURE,
      remove: async () => NOT_SUPPORTED_FAILURE,
      listSessions: () => fromSession(loadSessions),
      historyOf: (index, ...args) => fromSession(() => index.historyOf(...args)),
      probes: {
        probeList: () => cli.probeList(),
        probeAttach: () => cli.probeAttach(),
        version: () => cli.version()
      },
      metadata
    }
  }
}
