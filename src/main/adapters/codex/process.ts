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
import {
  codexSessionServerConfig,
  type IssuedSessionServer,
  type SessionServerFor
} from '../../../shared/agent-api/session-server'

/** Die Session, für die ein App Server startet: Jede Session hat ihren eigenen Prozess (`runtime` je Gespräch). */
export interface ServerSession {
  cwd: string
  sessionId: SessionId
}

export function planEnvironment(home: string, token: string, source: NodeJS.ProcessEnv = process.env) {
  const names = /^(PATH|SystemRoot|WINDIR|COMSPEC|PATHEXT|TEMP|TMP|APPDATA|LOCALAPPDATA|USERPROFILE|LANG|LC_ALL)$/i
  return {
    ...Object.fromEntries(Object.entries(source).filter(([key]) => names.test(key))),
    CODEX_HOME: home,
    ACCESS_TOKEN: token
  }
}

const provider = 'openai_chatgpt_plan'
const fields = {
  name: 'ChatGPT plan',
  base_url: 'https://api.openai.com/v1',
  env_key: 'ACCESS_TOKEN',
  wire_api: 'responses',
  requires_openai_auth: false,
  supports_websockets: false,
  request_max_retries: 0,
  stream_max_retries: 0
}
const config = {
  model_provider: provider,
  'windows.sandbox': 'unelevated',
  'features.unified_exec': false,
  'features.shell_snapshot': false,
  'shell_environment_policy.exclude': ['ACCESS_TOKEN', 'OPENAI_API_KEY', 'CODEX_API_KEY'],
  ...Object.fromEntries(
    Object.entries(fields).map(([field, value]) => ['model_providers.' + provider + '.' + field, value])
  )
}
/** `minimap`: der Server der Agenten-API für diese Session (agenten-zugriff/11), nur Befehl und Namen der Variablen. */
function serverArgs(approval: boolean, minimap?: IssuedSessionServer) {
  const agentApi = minimap ? codexSessionServerConfig(minimap.server) : {}
  return [
    'app-server',
    '--listen',
    'stdio://',
    ...Object.entries({ ...config, 'features.shell_tool': approval, ...agentApi }).flatMap(([key, value]) => [
      '-c',
      key + '=' + JSON.stringify(value)
    ])
  ]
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
    if (platform !== 'win32' || process.arch !== 'x64') return { reason: 'incompatible' } as const
    const file = await findBinary()
    if (!file) return { reason: 'not-installed' } as const
    const env = planEnvironment(root, '')
    try {
      await mkdir(root, { recursive: true })
      const { stdout } = await promisify(execFile)(file, ['--version'], {
        env,
        cwd: root,
        windowsHide: true,
        timeout: 5000
      })
      const version = /^codex-cli (\d{1,5}\.\d{1,5}\.\d{1,5})$/.exec(stdout.trim())?.[1]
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
          const extra = { ...environment(), ...minimap?.variables }
          return connect(file, { home, token, extra, ...(minimap && { minimap }) }, approval, account, owners)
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
  home: string
  token: string
  extra: Readonly<Record<string, string>>
  minimap?: IssuedSessionServer
}

function connect(
  file: string,
  { home, token, extra, minimap }: ServerStart,
  approval: boolean,
  account: string,
  owners?: CheckoutOwners
): Pipe {
  const child = started(minimap, () =>
    spawn(file, serverArgs(approval, minimap), {
      cwd: home,
      env: { ...extra, ...planEnvironment(home, token) },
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
