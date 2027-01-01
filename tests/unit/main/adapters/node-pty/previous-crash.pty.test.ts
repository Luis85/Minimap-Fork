/** Der Kern mit dem PTY-Master stirbt hart. Der Agent protokolliert SIGHUP
 * unabhängig vom verlorenen Terminal und läuft bis zur ausdrücklichen Eskalation. */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { turnProcess } from '@src/main/adapters/turn-process'
import { psProcesses } from '@src/main/adapters/node-pty/process-tree'

const agent = [
  "process.on('SIGHUP', () => require('node:fs').appendFileSync(process.argv[1], 'H'))",
  "console.log('bereit')",
  'setTimeout(() => process.exit(), 30000)'
].join('; ')
const holder = [
  "const pty = require('node-pty').spawn(process.execPath, ['-e', process.argv[1], process.argv[2]])",
  "pty.onData(data => { if (data.includes('bereit')) process.send(pty.pid) })"
].join('; ')

async function alive(pid: number) {
  if (process.platform !== 'linux') return !turnProcess().exited(pid)
  // Auch in Containern, deren PID 1 beendete Kinder nicht abholt.
  const stat = await readFile('/proc/' + pid + '/stat', 'utf8').catch(() => '')
  return !!stat && stat.slice(stat.lastIndexOf(') ') + 2, -1)[0] !== 'Z'
}

async function terminalPid(core: ReturnType<typeof spawn>) {
  const gone = new AbortController()
  core.once('exit', () => gone.abort())
  const signal = AbortSignal.any([gone.signal, AbortSignal.timeout(8000)])
  const [ready] = await once(core, 'message', { signal })
  if (typeof ready !== 'number' || ready <= 1) throw Error('Keine PTY-Wurzel')
  return ready
}

async function stopFixture(core: ReturnType<typeof spawn>, pid?: number, stamp?: string) {
  if (core.exitCode === null && core.signalCode === null) core.kill('SIGKILL')
  if (pid && stamp && turnProcess().startOf!(pid) === stamp && (await alive(pid))) process.kill(pid, 'SIGKILL')
}

it('beendet die alte Terminalgruppe nach einem echten Absturz ihres Halters', async ({ skip }) => {
  skip(process.platform === 'win32', 'Nur Unix trennt die PTY mit SIGHUP.')
  const dir = await mkdtemp(join(tmpdir(), 'minimap-pty-'))
  const log = join(dir, 'signal')
  const core = spawn(process.execPath, ['-e', holder, agent, log], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] })
  let pid: number | undefined
  let stamp: string | undefined
  try {
    const ready = await terminalPid(core)
    pid = ready
    stamp = turnProcess().startOf!(pid)
    expect(stamp).toBeTruthy()
    const closed = once(core, 'exit')
    core.kill('SIGKILL')
    await closed
    const next = turnProcess()
    const root = (await psProcesses().snapshot())?.find((row) => row.pid === ready)
    expect(root?.pgid).toBe(pid)
    if (process.platform === 'linux') expect(root?.tty).toBe('?')
    if (process.platform === 'darwin') console.info('macOS nach SIGKILL des PTY-Halters, tty laut ps:', root?.tty)
    expect(next.startOf!(pid)).toBe(stamp)
    const received = () => readFile(log, 'utf8').catch(() => '')
    if (process.platform === 'linux') await vi.waitFor(async () => expect(await received()).toContain('H'))
    const before = await received()
    expect(await next.stopTerminal!(pid, stamp!, true)).toBe(false)
    expect(await next.stopTerminal!(pid, stamp!, false)).toBe(true)
    await vi.waitFor(async () => expect((await received()).length).toBeGreaterThan(before.length))
    expect(await alive(pid)).toBe(true)
    expect(await next.stopTerminal!(pid, stamp!, true)).toBe(true)
    await vi.waitFor(async () => expect(await alive(ready)).toBe(false), { timeout: 5000 })
    expect(next.exited(pid)).toBe(true)
    await vi.waitFor(() => expect(next.terminalPending!(ready, stamp!)).toBe(false), { timeout: 5000 })
  } finally {
    await stopFixture(core, pid, stamp)
    await rm(dir, { recursive: true, force: true })
  }
}, 20000)
