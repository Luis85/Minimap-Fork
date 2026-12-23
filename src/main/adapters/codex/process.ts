import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { mkdir, stat } from 'node:fs/promises'
import { probeProtocol, qualified, type Evidence } from './protocol'
import { createInterface } from 'node:readline'
import { claimThread } from './thread-owner'
import type { CheckoutOwners } from '../../ports/checkout-owners'
import type { Disposable } from '../../ports/disposable'
import type { SessionId } from '../../../shared/brands'
import type { IssuedSessionServer, SessionServerFor } from '../../../shared/agent-api/session-server'
import { codexServerValues } from '../../../shared/cli-calls/codex'
import { pathSupported } from '../../../shared/cli-calls/compose'
import { launchEnvironment } from '../../../shared/cli-calls/environment'
import type { PathOverrides, StoredOverrides } from '../../../shared/cli-calls/types'
import type { CallPrograms } from '../../ports/agent-cli'
import { codexCall, codexProbe, codexSystem } from './call'

/** Die Session, für die ein App Server startet: Jede Session hat ihren eigenen Prozess (`runtime` je Gespräch). */
export interface ServerSession {
  cwd: string
  sessionId: SessionId
}

/** Die Umgebung der Proben aus dem Katalog (`codex.probe`): das Erlaubte aus `source`, Profil und Token darüber. */
export function planEnvironment(
  home: string,
  token: string,
  source: NodeJS.ProcessEnv = process.env,
  overrides: PathOverrides = {}
) {
  const probe = codexProbe({}, { CODEX_HOME: home, ACCESS_TOKEN: token }, overrides)
  if ('reason' in probe) throw new Error(probe.reason)
  return launchEnvironment(probe, source)
}

export interface Pipe {
  readonly exited: Promise<void>
  claim(thread: string): Promise<boolean>
  markWriter(cwd: string, thread: string): Promise<Disposable | undefined>
  send(line: string): void
  close(): void
  listen(line: (line: string) => void, end: () => void): void
}

/** Der Grund der Programmsuche als Grund der Prüfung; `unanswered` heißt, die Probe der Version lief nicht durch. */
const SEARCH_REASONS = {
  'program-missing': 'not-installed',
  'program-incompatible': 'incompatible',
  unsupported: 'incompatible',
  unanswered: 'failed'
} as const

/** Datei und Version des Programms, oder warum es nicht taugt; ein zu altes nennt seine Version dazu. */
async function installed(programs: Pick<CallPrograms, 'locate' | 'version'>) {
  const located = await programs.locate('codex')
  if ('reason' in located) return { reason: SEARCH_REASONS[located.reason] }
  const found = await programs.version('codex')
  if (!('reason' in found)) return { file: located.file, version: found.version }
  return { reason: SEARCH_REASONS[found.reason], ...(found.version && { version: found.version }) }
}

// Die lokale Installation darf nur bei unveränderter Datei eine erfolgreiche Probe wiederverwenden.
export function localServer(
  platform: string,
  root: string,
  /** Programm, Version und Hilfe aus der einen Programmsuche (cli-aufrufe/07, 49), bei jeder Prüfung neu gefragt. */
  programs: Pick<CallPrograms, 'locate' | 'version' | 'help'>,
  tools: 'approval' | 'workspace' = 'approval',
  owners?: CheckoutOwners,
  /** Die Variablen des MCP-Endpunkts, bei jedem Start des Servers neu gefragt (mcp-server/03, Q9). */
  environment: () => Readonly<Record<string, string>> = () => ({}),
  /** Der Server `minimap` mit Token je Session für den App Server einer Session (agenten-zugriff/11). */
  agentApi?: SessionServerFor,
  /** Die gespeicherten Abweichungen (cli-aufrufe/08), bei jedem Start des Servers neu gefragt. */
  stored: StoredOverrides = () => ({})
) {
  let cached: { key: string; evidence: Evidence } | undefined
  return async () => {
    if (!pathSupported('codex.chat', codexSystem(platform))) return { reason: 'incompatible' } as const
    try {
      const found = await installed(programs)
      if ('reason' in found) return found
      const { file, version } = found
      // Die Proben mit den gespeicherten Abweichungen von `codex.probe`, wie die Vorschau sie zeigt.
      const probe = stored('codex.probe')
      const env = planEnvironment(root, '', process.env, probe)
      await mkdir(root, { recursive: true })
      const key = await fileIdentity(file, version)
      const evidence =
        cached?.key === key
          ? cached.evidence
          : await probeProtocol(file, root, env, probe).catch(() => 'blocked' as const)
      if (evidence === 'blocked' || (await fileIdentity(file, version)) !== key)
        return { reason: 'incompatible', version } as const
      cached = { key, evidence }
      const approval = version === qualified && evidence === 'approval'
      return {
        version,
        approval,
        verified: true,
        identity: key,
        workspace: approval && tools === 'workspace',
        connect: async (account: string, token: string, session?: ServerSession) => {
          const home = join(root, 'threads', account)
          await mkdir(home, { recursive: true })
          if ((await fileIdentity(file, version)) !== key) return
          const minimap = session && agentApi?.(session)
          const extra = { ...environment(), ...minimap?.variables }
          const start = { file, home, platform, extra, overrides: stored('codex.chat'), help: programs.help }
          return connect({ ...start, token, ...(minimap && { minimap }) }, approval, account, owners)
        }
      }
    } catch {
      return { reason: 'failed' } as const
    }
  }
}
async function fileIdentity(file: string, version: string) {
  const info = await stat(file)
  return JSON.stringify([file, version, info.ino, info.size, info.mtimeMs, info.ctimeMs])
}

/** Wirft der Start, endet das Token gleich mit. */
function started<T>(minimap: IssuedSessionServer | undefined, start: () => T): T {
  try {
    return start()
  } catch (error) {
    minimap?.end()
    throw error
  }
}

interface ServerStart {
  overrides: PathOverrides
  /** Die Hilfe der Programmsuche vor einem Start mit Zusatzargumenten. */
  help: CallPrograms['help']
  file: string
  home: string
  platform: string
  token: string
  /** Die Variablen des Endpunkts und des Servers `minimap`; Protokollvariablen des Wegs `codex.chat`. */
  extra: Readonly<Record<string, string>>
  minimap?: IssuedSessionServer
}

/** Der Aufruf des App Servers aus dem Katalog (`codex.chat`); ein Grund startet nichts und beendet das Token. */
async function connect(
  { file, home, platform, token, extra, minimap, overrides, help }: ServerStart,
  approval: boolean,
  account: string,
  owners?: CheckoutOwners
): Promise<Pipe | undefined> {
  const request = {
    values: codexServerValues(approval, minimap?.server),
    input: { kind: 'rpc-items', value: '' },
    env: { ...extra, CODEX_HOME: home, ACCESS_TOKEN: token },
    overrides
  } as const
  const plan = await codexCall('codex.chat', request, platform, { help })
  if ('reason' in plan) {
    minimap?.end()
    return undefined
  }
  const child = started(minimap, () =>
    spawn(file, [...plan.args], {
      cwd: home,
      env: launchEnvironment(plan, process.env),
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore']
    })
  )
  // Ein geschlossenes Rohr oder ein versandtes Signal bestätigt kein Prozessende.
  const exited = new Promise<void>((resolve) => {
    child.once('exit', () => resolve())
    child.once('close', () => {
      if (child.pid === undefined) resolve()
    })
  })
  // Das Token je Session gilt, solange der Prozess lebt (agenten-zugriff/11).
  if (minimap) void exited.then(() => minimap.end())
  return {
    exited,
    claim: (thread) => claimThread(home, thread, child.pid, exited),
    markWriter: async (cwd, thread) => owners?.mark(cwd, 'codex', account, thread, child.pid, exited),
    send(line) {
      child.stdin.write(line + '\n')
    },
    close() {
      child.stdin.end()
      child.kill()
    },
    listen(line, end) {
      child.once('error', end)
      child.once('close', end)
      child.stdin.on('error', end)
      child.stdout.on('error', end)
      createInterface({ input: child.stdout }).on('line', line).once('close', end)
    }
  }
}
