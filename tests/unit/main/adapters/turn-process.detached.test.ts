/** Eine PTY ohne steuerndes Terminal darf nur die belegte eigene Gruppe erreichen. */
import { afterEach, expect, it, vi } from 'vitest'
import { turnProcess } from '@src/main/adapters/turn-process'
import { psProcesses, type ProcessTable } from '@src/main/adapters/node-pty/process-tree'

const platform = vi.hoisted(() => ({ id: 'linux' }))
const native = vi.hoisted(() => ({ stat: vi.fn(), getsid: vi.fn(), getpgid: vi.fn() }))
vi.mock('@src/main/adapters/platform', () => ({ platform }))
vi.mock('@src/main/adapters/process-exit', () => ({ processExited: () => false }))
vi.mock('node:fs', () => ({ readFileSync: native.stat }))
vi.mock('@src/main/adapters/process-start', () => ({
  platformStart: () => 'boot:42',
  systemLibrary: () => ({ func: (name: string) => (name.includes('getsid') ? native.getsid : native.getpgid) })
}))
vi.mock('@src/main/adapters/node-pty/process-tree', async (original) => ({
  ...(await original<typeof import('@src/main/adapters/node-pty/process-tree')>()),
  psProcesses: vi.fn()
}))

const pid = process.pid + 10
const root = { pid, pgid: pid, ppid: 1, tty: '?', command: 'agent' }
const child = { ...root, pid: pid + 1, ppid: pid }
const other = { ...root, pid: pid + 2, pgid: pid + 2 }
const stamp = 'boot:42'

function setup() {
  const snapshot = vi.fn<() => Promise<ProcessTable>>().mockResolvedValue([root, child, other])
  const kill = vi.fn()
  vi.mocked(psProcesses).mockReturnValue({ self: process.pid, snapshot, snapshotNow: vi.fn(), kill })
  const proc = { state: 'S', sid: pid, pgid: pid, child: 'S', threads: '1' }
  native.stat.mockImplementation((path: string) => {
    if (path.endsWith('boot_id')) return 'boot'
    const id = Number(path.split('/')[2])
    // Feld 20 ist num_threads, Feld 22 die Startzeit.
    return `${id} (agent (chat)) ${id === pid ? proc.state : proc.child} 1 ${proc.pgid} ${proc.sid} ${'0 '.repeat(13)}${proc.threads} 0 42`
  })
  const host = turnProcess()
  return { host, proc, snapshot, kill, stop: (force = false) => host.stopTerminal!(pid, stamp, force) }
}
afterEach(() => {
  platform.id = 'linux'
  vi.useRealTimers()
  vi.resetAllMocks()
})

it('verlangt unter Linux sowohl die eigene Sitzung als auch die eigene Gruppe', async () => {
  const { proc, stop, kill } = setup()
  proc.sid++
  expect(await stop()).toBe(false)
  proc.sid = pid
  proc.pgid++
  expect(await stop()).toBe(false)
  expect(kill).not.toHaveBeenCalled()
})

it('verlangt auch unter macOS die eigene Sitzung und den Gruppenleiter', async () => {
  platform.id = 'darwin'
  const { stop, kill } = setup()
  native.getsid.mockReturnValueOnce(-1).mockReturnValue(pid)
  native.getpgid.mockReturnValueOnce(pid + 1).mockReturnValue(pid)
  expect(await stop()).toBe(false)
  expect(await stop()).toBe(false)
  expect(kill).not.toHaveBeenCalled()
  expect(await stop()).toBe(true)
  expect(kill).toHaveBeenCalledWith({ groups: [pid], pids: [] }, 'SIGHUP')
})

it('erweitert nach dem Verlust der PTY die Zielgruppe auch bei gleichem neuen TTY nicht', async () => {
  const { stop, kill, snapshot } = setup()
  expect(await stop()).toBe(true)
  snapshot.mockResolvedValue([root, child, other].map((row) => ({ ...row, tty: 'pts/2' })))
  expect(await stop(true)).toBe(true)
  expect(kill.mock.calls).toEqual([[{ groups: [pid], pids: [] }, 'SIGHUP'], [{ groups: [pid], pids: [] }]])
})

it('hält die Session einer beendeten Wurzel bis zum letzten lebenden Kind gesperrt', async () => {
  vi.useFakeTimers()
  const { host, stop, kill, proc } = setup()
  expect(await stop()).toBe(true)
  proc.state = 'Z'
  expect(host.exited(pid)).toBe(true)
  expect(host.terminalPending!(pid, stamp)).toBe(true)
  await vi.advanceTimersByTimeAsync(600)
  expect(host.terminalPending!(pid, stamp)).toBe(true)
  expect(await stop(true)).toBe(true)
  expect(kill).toHaveBeenLastCalledWith({ groups: [pid], pids: [] })
  proc.child = 'Z'
  await vi.advanceTimersByTimeAsync(600)
  expect(host.terminalPending!(pid, stamp)).toBe(false)
})

it('behandelt nur den belegten Zustand Z für diese PID als Ende', () => {
  const { host, proc } = setup()
  proc.state = 'T'
  expect(host.exited(pid)).toBe(false)
  native.stat.mockReturnValueOnce('1 (fremd) Z ' + '0 '.repeat(19))
  expect(host.exited(pid)).toBe(false)
  native.stat.mockImplementationOnce(() => {
    throw Error('unlesbar')
  })
  expect(host.exited(pid)).toBe(false)
})

it('löst beim nachgewiesenen PID-Wechsel die abgelöste Gruppe, ohne auf die fremde Gruppe zu warten', async () => {
  const { host, stop, kill } = setup()
  expect(await stop()).toBe(true)
  native.stat.mockImplementation((path: string) =>
    path.endsWith('boot_id') ? 'boot' : `${pid} (neu) S 1 ${pid} ${pid} ${'0 '.repeat(15)}43`
  )
  expect(host.terminalPending!(pid, stamp)).toBe(false)
  expect(await stop(true)).toBe(false)
  expect(kill).toHaveBeenCalledTimes(1)
})

it('erfordert auch vor der Eskalation den Sitzungsnachweis der abgelösten Wurzel', async () => {
  const { proc, stop, kill } = setup()
  expect(await stop()).toBe(true)
  proc.sid++
  await stop(true)
  expect(kill).toHaveBeenCalledTimes(1)
})

it.each(['2', '0', '?'])('gibt eine Wurzel im Zustand Z mit num_threads=%s nicht frei', (threads) => {
  const { host, proc } = setup()
  proc.state = 'Z'
  proc.threads = threads
  expect(host.exited(pid)).toBe(false)
  proc.threads = '1'
  expect(host.exited(pid)).toBe(true)
})
