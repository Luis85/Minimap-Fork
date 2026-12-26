/**
 * Der Kern aus `minimap serve` mit der ganzen Kette hinter `coreHeld` (agenten-zugriff/68): der Adapter der CLI, die
 * Konten, die Zusammenführung der Anbieter, die Statusabfrage und die Prüfung sind die echten. Ersetzt sind nur der
 * Prozess `claude`, die Listen der Transkripte und die Suche nach dem Programm.
 */
import { resolve } from 'node:path'
import { vi } from 'vitest'
import { claudeCli } from '@src/main/adapters/claude-cli'
import { claudeProvider } from '@src/main/adapters/claude-provider'
import { jsonAccountBindings } from '@src/main/adapters/app-data/account-bindings'
import { accountSessions } from '@src/main/app/account-sessions'
import { aggregateSessionProviders } from '@src/main/app/aggregate-sessions'
import { sessionParts } from '@src/main/app/session-parts'
import { coreHeld } from '@src/main/quit'
import type { AgentSessions } from '@src/main/ports/agent-provider'
import type { LocatedSession } from '@src/main/ports/agent-session-data'
import type { ShellResult } from '@src/main/ports/claude-cli'
import { FIRST_ACCOUNT } from '@src/shared/accounts/account'
import type { NotCheckedCause } from '@src/shared/agent-api/own-commands'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { memoryAppData } from './app-data'
import { fakeClaudeData } from './claude-data'
import { cliCallsOn } from './cli-calls'
import { fakePage } from './connection'
import { sid } from './session-id'
import { sessionsWithFakes, type EnvironmentPage } from './sessions'

type Parts = Parameters<typeof coreHeld>[0]

export const folder = absolutePath(resolve('/projekte/nordlicht'))
export const WORK = 'claude:8d5f3b8e-6a3c-4f43-9d0b-0f6f8f5a1c11'
/** Der Anfang jeder Ausgabe, die nirgends erscheinen darf. */
export const SECRET = '/Users/alice/geheim'

const answer = (stdout: string, exitCode = 0): ShellResult => ({ stdout, stderr: SECRET, exitCode })
/** Eine Antwort von `claude agents` mit diesen Sessions im Hintergrund. */
export const agents = (...rows: { id: SessionId; status?: string }[]) =>
  answer(
    JSON.stringify(
      rows.map(({ id, status = 'busy' }) => ({
        ...{ sessionId: id, id: id.slice(0, 8), name: 'Eine', kind: 'background', status, cwd: folder },
        startedAt: 1
      }))
    )
  )
/** Ein Eintrag ohne volle Session-ID, neben den lesbaren in `text`. */
export const withUnreadable = ({ stdout }: ShellResult) =>
  answer(JSON.stringify([...(JSON.parse(stdout) as unknown[]), { id: 'kurz' }]))
export const exits = (exitCode: number) => answer(SECRET, exitCode)
export const prints = (stdout: string) => answer(stdout)

export const transcript = (sessionId: SessionId, providerId?: LocatedSession['providerId']): LocatedSession => ({
  ...{ sessionId, cwd: folder, summary: 'Alt', lastModified: 1 },
  ...(providerId && { providerId })
})
export const old = sid('alte-session')

/** Was `claude agents` und die Liste der Sessions eines Kontos sagen; ein `Error` heißt, das Lesen scheitert. */
export interface Account {
  agents: ShellResult | Error
  sessions: LocatedSession[] | Error
}

const read = async <T>(value: T | Error): Promise<T> => {
  if (value instanceof Error) throw value
  return value
}

function providerOf(account: Account): AgentSessions {
  const calls = cliCallsOn({ runClaude: async () => read(account.agents) })
  const { data } = fakeClaudeData({ listSessions: async () => read(account.sessions) })
  return claudeProvider(calls, claudeCli(calls, 'linux'), data).sessions
}

export interface HeldCoreOptions {
  first?: Partial<Account>
  /** Ein zweites Konto; ohne Angabe gibt es nur das erste. */
  work?: Partial<Account>
  /** Die Sessions von Gemini; `false`: Der Anbieter ist nicht angemeldet. */
  gemini?: LocatedSession[] | false
  over?: Partial<Parts>
}

/** Ohne Angabe antwortet `claude`, nichts läuft, eine Umgebung ist offen und nichts anderes hält den Kern. */
export function heldCore({ first, work, gemini = [], over = {} }: HeldCoreOptions = {}) {
  const state = {
    first: { agents: agents(), sessions: [], ...first } as Account,
    work: { agents: agents(), sessions: [], ...work } as Account,
    missing: false as boolean | Promise<boolean>,
    chosen: false,
    asks: true,
    off: new Set<string>(),
    open: true
  }
  const further = {
    ids: () => (work ? [WORK] : []),
    agentOf: (id: string) => (id === WORK && work ? { sessions: providerOf(state.work) } : undefined),
    folderOf: () => '/konten/arbeit',
    onChanged: () => ({ dispose: () => {} })
  }
  const claude = accountSessions(
    providerOf(state.first),
    further,
    jsonAccountBindings(memoryAppData().appData),
    () => '/konten/erstes'
  )
  const other = {
    listAgents: async () => ({ ok: true, value: [] }),
    listSessions: async () => ({ ok: true, value: gemini || [] }),
    metadata: fakeClaudeData().data
  } as unknown as AgentSessions
  const merged = aggregateSessionProviders(claude, gemini ? [{ sessions: other }] : [])
  const { cli, data } = sessionParts(merged, fakeClaudeData().data)
  const page = { ...fakePage(1), isClosed: () => false }
  const window = { environment: { path: folder, name: 'nordlicht' }, page } as unknown as EnvironmentPage
  const fakes = sessionsWithFakes(
    () => (state.open ? [window] : []),
    () => data.listSessions(),
    { enabled: () => state.asks, accountOf: (id) => cli.accountOf?.(id) }
  )
  fakes.listAgents.mockImplementation(cli.listAgents as never)
  fakes.data.unreadAccounts = () => data.unreadAccounts?.() ?? []
  const { sessions } = fakes
  const missing = vi.fn(async () => state.missing)
  const log = { error: vi.fn(), info: vi.fn() }
  const core = coreHeld({
    sessions,
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: async () => [] },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 },
    workflowJobs: () => 0,
    claude: { chosen: () => state.chosen, missing },
    claudeOn: (account: string) => !state.off.has(account),
    environmentOpen: () => state.open,
    unsaved: async () => false,
    hasOpenWindow: () => false,
    log,
    ...over
  } as unknown as Parts)
  sessions.watchStatus()
  /** Grund und Ursache, wie sie `serve-core.ts` bekommt. */
  async function held(): Promise<[reason: string | undefined, cause?: NotCheckedCause]> {
    const causes: NotCheckedCause[] = []
    const asked = core.by({ why: (cause) => void causes.push(cause) })
    await vi.advanceTimersByTimeAsync(0)
    const reason = await asked
    const cause = causes.at(-1)
    return cause ? [reason, cause] : [reason]
  }
  return { state, core, held, missing, log, sessions, merged, asked: fakes.listAgents }
}

export const firstAccount = FIRST_ACCOUNT.id
