/**
 * Ein Lauf von `az` ohne Shell (azure-devops/02): Zeitgrenze, Abbruch und eine Grenze der Ausgabe beenden den Prozess
 * samt Kindprozessen. Unter Windows über `taskkill /T`, sonst als eigene Prozessgruppe. Ausgabe und Fehlertext bleiben
 * im Adapter.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { win32 } from 'node:path'
import type { PlatformId } from '../../ports/host-platform'
import type { AzProgram } from './program'

export interface AzRunOptions {
  system: PlatformId
  cwd: string
  env: Record<string, string>
  signal: AbortSignal
  timeoutMs: number
}

export type AzRun =
  | { exitCode: number; stdout: string; stderr: string }
  | { reason: 'program-missing' | 'timeout' | 'cancelled' | 'unavailable' }

type StopReason = 'timeout' | 'cancelled' | 'unavailable'

const OUTPUT_BYTES = 32 * 1024 * 1024
/** So lange wartet ein Ende höchstens darauf, dass der Prozess zu ist. */
const STOP_GRACE_MS = 5_000

function killTree(system: PlatformId, child: ChildProcess, systemRoot: string | undefined): void {
  if (child.pid === undefined) return
  try {
    if (system !== 'win32') process.kill(-child.pid, 'SIGKILL')
    else
      spawn(
        win32.join(systemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'),
        ['/pid', String(child.pid), '/T', '/F'],
        { windowsHide: true, stdio: 'ignore' }
      ).on('error', () => child.kill())
  } catch {
    // Schon beendet.
  }
}

/** Sammelt beide Ausgaben; `full` meldet, dass die Grenze erreicht ist. */
function collect(child: ChildProcess, full: () => void) {
  const chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] }
  let bytes = 0
  for (const name of ['stdout', 'stderr'] as const)
    child[name]?.on('data', (chunk: Buffer) => {
      bytes += chunk.length
      if (bytes > OUTPUT_BYTES) full()
      else chunks[name].push(chunk)
    })
  return (name: keyof typeof chunks): string => Buffer.concat(chunks[name]).toString('utf8')
}

export function runAz(program: AzProgram, args: readonly string[], options: AzRunOptions): Promise<AzRun> {
  const { system, cwd, env, signal, timeoutMs } = options
  if (signal.aborted) return Promise.resolve({ reason: 'cancelled' })
  return new Promise((resolve) => {
    const child = spawn(program.file, [...program.before, ...args], {
      cwd,
      env,
      shell: false,
      windowsHide: true,
      detached: system !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let stopped: StopReason | undefined
    let grace: ReturnType<typeof setTimeout> | undefined
    const finish = (run: AzRun): void => {
      clearTimeout(timer)
      clearTimeout(grace)
      signal.removeEventListener('abort', cancel)
      resolve(run)
    }
    const stop = (reason: StopReason): void => {
      if (stopped) return
      stopped = reason
      killTree(system, child, env['SystemRoot'])
      grace = setTimeout(() => finish({ reason }), STOP_GRACE_MS)
    }
    const cancel = (): void => stop('cancelled')
    const timer = setTimeout(() => stop('timeout'), timeoutMs)
    signal.addEventListener('abort', cancel, { once: true })
    const text = collect(child, () => stop('unavailable'))
    child.on('error', () => {
      if (child.pid === undefined) finish({ reason: 'program-missing' })
    })
    child.on('close', (exitCode) => {
      if (stopped) finish({ reason: stopped })
      else finish({ exitCode: exitCode ?? 1, stdout: text('stdout'), stderr: text('stderr') })
    })
  })
}
