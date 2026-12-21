import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { isAbsolute, join } from 'node:path'
import { access, mkdir, stat } from 'node:fs/promises'
import { probeProtocol, qualified, type Evidence } from './protocol'
import { createInterface } from 'node:readline'
import { claimThread } from './thread-owner'
import type { CheckoutOwners } from '../../ports/checkout-owners'
import type { Disposable } from '../../ports/disposable'
import type { SessionId } from '../../../shared/brands'
import type { IssuedSessionServer, SessionServerFor } from '../../../shared/agent-api/session-server'
import { codexProbeValues, codexServerValues } from '../../../shared/cli-calls/codex'
import { pathSupported } from '../../../shared/cli-calls/compose'
import { launchEnvironment } from '../../../shared/cli-calls/environment'
import { codexCall, codexProbe, codexSystem } from './call'

/** Die Session, für die ein App Server startet: Jede Session hat ihren eigenen Prozess (`runtime` je Gespräch). */
export interface ServerSession {
  cwd: string
  sessionId: SessionId
}

/** Die Umgebung der Proben aus dem Katalog (`codex.probe`): das Erlaubte aus `source`, Profil und Token darüber. */
export function planEnvironment(home: string, token: string, source: NodeJS.ProcessEnv = process.env) {
  const probe = codexProbe({}, { CODEX_HOME: home, ACCESS_TOKEN: token })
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

export async function findBinary() {
  const directories = (process.env['PATH'] ?? '').split(';').filter(isAbsolute)
  const appData = process.env['APPDATA']
  if (appData)
    directories.unshift(
      join(
        appData,
        'npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin'
      )
    )
  for (const directory of directories) {
    const file = join(directory, 'codex.exe')
    if (
      await access(file).then(
        () => true,
        () => false
      )
    )
      return file
  }
  return undefined
}

// Die lokale Installation darf nur bei unveränderter Datei eine erfolgreiche Probe wiederverwenden.
export function localServer(
  platform: string,
  root: string,
  tools: 'approval' | 'workspace' = 'approval',
  owners?: CheckoutOwners,
  /** Die Variablen des MCP-Endpunkts, bei jedem Start des Servers neu gefragt (mcp-server/03, Q9). */
  environment: () => Readonly<Record<string, string>> = () => ({}),
  /** Der Server `minimap` mit Token je Session für den App Server einer Session (agenten-zugriff/11). */
  agentApi?: SessionServerFor
) {
  let cached: { key: string; evidence: Evidence } | undefined
  return async () => {
    if (!pathSupported('codex.chat', codexSystem(platform))) return { reason: 'incompatible' } as const
    const file = await findBinary()
    if (!file) return { reason: 'not-installed' } as const
    try {
      const env = planEnvironment(root, '')
      await mkdir(root, { recursive: true })
      const version = await probeVersion(file, root, env)
      if (!version) return { reason: 'incompatible' } as const
      if (!version.startsWith('0.') || Number(version.split('.')[1]) < 175)
        return { reason: 'incompatible', version } as const
      const key = await fileIdentity(file, version)
      const evidence =
        cached?.key === key ? cached.evidence : await probeProtocol(file, root, env).catch(() => 'blocked' as const)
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
          const start = { file, home, platform, extra: { ...environment(), ...minimap?.variables } }
          return connect({ ...start, token, ...(minimap && { minimap }) }, approval, account, owners)
        }
      }
    } catch {
      return { reason: 'failed' } as const
    }
  }
}
/** `codex --version` aus dem Katalog (`codex.probe`); `undefined`, wenn die Ausgabe keine Version nennt. */
async function probeVersion(file: string, root: string, env: NodeJS.ProcessEnv) {
  const probe = codexProbe(codexProbeValues('version'))
  if ('reason' in probe) return undefined
  const { stdout } = await promisify(execFile)(file, [...probe.args], {
    env,
    cwd: root,
    windowsHide: true,
    timeout: 5000
  })
  return /^codex-cli (\d{1,5}\.\d{1,5}\.\d{1,5})$/.exec(stdout.trim())?.[1]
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
  { file, home, platform, token, extra, minimap }: ServerStart,
  approval: boolean,
  account: string,
  owners?: CheckoutOwners
): Promise<Pipe | undefined> {
  const request = {
    values: codexServerValues(approval, minimap?.server),
    input: { kind: 'rpc-items', value: '' },
    env: { ...extra, CODEX_HOME: home, ACCESS_TOKEN: token }
  } as const
  const plan = await codexCall('codex.chat', file, request, platform)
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
