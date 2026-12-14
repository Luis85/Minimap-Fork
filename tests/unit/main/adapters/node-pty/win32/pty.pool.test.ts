import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PtyPort } from '@src/main/ports/pty'
import { type Helper, log, request, requests, settle, watch } from './pty.testutil'

const forks = vi.hoisted(() => [] as unknown[])
const forkOptions = vi.hoisted(() => [] as unknown[])
const forkArgs = vi.hoisted(() => [] as string[][])
const forkFails = vi.hoisted(() => ({ next: false }))
vi.mock('electron', async () =>
  (await import('./pty.testutil')).forkingElectron({ forks, forkOptions, forkArgs, forkFails })
)
vi.mock('@src/main/adapters/node-pty/win32/process?modulePath', () => ({ default: 'helper.js' }))
vi.mock('@src/shared/util/timing', () => ({
  timeOperation: (_name: string, run: () => unknown) => run()
}))

let port: PtyPort
let module: typeof import('@src/main/adapters/node-pty/win32/pty')
beforeEach(async () => {
  forks.length = 0
  log.error.mockClear()
  vi.resetModules()
  module = await import('@src/main/adapters/node-pty/win32/pty')
  port = module.windowsPty(log, '/app/job_object.node', 3)
})

const helper = (index: number): Helper => forks[index] as Helper
const starts = (index: number) => requests(helper(index), 'start').map((message) => message.id)

describe('Mehrere Helfer (technik/204)', () => {
  it('wählt den Helfer mit den wenigsten Terminals, bei Gleichstand den vorderen', () => {
    expect(module.leastBusySlot([0, 0, 0])).toBe(0)
    expect(module.leastBusySlot([2, 1, 1])).toBe(1)
    expect(module.leastBusySlot([1, 1, 0])).toBe(2)
    expect(module.leastBusySlot([3])).toBe(0)
  })

  it('startet einen weiteren Helfer erst, wenn ein Terminal ihn braucht, und verteilt reihum', () => {
    port.warmUp()
    expect(forks).toHaveLength(1)
    for (let index = 0; index < 4; index++) port.spawn(request)
    expect(forks).toHaveLength(3)
    expect([starts(0).length, starts(1).length, starts(2).length]).toEqual([2, 1, 1])
  })

  it('ein endendes Terminal macht seinen Helfer wieder frei für das nächste', () => {
    const first = port.spawn(request)
    port.spawn(request)
    const id = starts(0)[0]!
    watch(first)
    helper(0).emit('message', { kind: 'exit', id, exitCode: 0, beforeOutput: false, killed: false })
    port.spawn(request)
    expect(forks).toHaveLength(2)
    expect(starts(0)).toHaveLength(2)
  })

  it('endet ein Helfer unerwartet, enden nur seine Terminals; die anderen laufen weiter', async () => {
    const terminals = [port.spawn(request), port.spawn(request)].map(watch)
    helper(1).emit('exit', 1)
    await settle()
    expect(terminals[1]!.exits).toEqual([{ kind: 'host-lost' }])
    expect(terminals[0]!.exits).toEqual([])
    const id = starts(0)[0]!
    helper(0).emit('message', { kind: 'data', id, data: 'weiter' })
    expect(terminals[0]!.output).toEqual(['weiter'])
  })

  it('beantwortet nach dem Ende eines Helfers nur die Fragen an ihn mit „unbekannt“', async () => {
    const [first, second] = [port.spawn(request), port.spawn(request)]
    const asked = [first!.processes(), second!.processes()]
    helper(1).emit('exit', 1)
    expect(await asked[1]).toBeUndefined()
    const [message] = requests(helper(0), 'processes') as unknown as { request: number }[]
    helper(0).emit('message', { kind: 'processes', request: message!.request, processes: [] })
    expect(await asked[0]).toEqual([])
  })

  it('zählt den ersten Start jedes Helfers nicht als Neustart: Enden alle drei, starten alle drei neu', () => {
    vi.useFakeTimers()
    try {
      for (let index = 0; index < 3; index++) port.spawn(request)
      vi.advanceTimersByTime(1_000)
      for (const index of [0, 1, 2]) helper(index).emit('exit', 1)
      expect(forks).toHaveLength(6)
      const again = watch(port.spawn(request))
      expect(again.exits).toEqual([])
      expect(log.error).not.toHaveBeenCalledWith('ConPTY-Helfer starten', expect.anything())
    } finally {
      vi.useRealTimers()
    }
  })

  it('sperrt nach zu vielen Abstürzen alle Helfer zusammen', async () => {
    vi.useFakeTimers()
    try {
      port.spawn(request)
      for (let round = 0; round < 6; round++) {
        vi.advanceTimersByTime(1_000)
        helper(forks.length - 1).emit('exit', 1)
      }
      expect(forks).toHaveLength(6)
      const refused = port.spawn(request)
      const end = vi.fn()
      refused.onExit(end)
      await expect(refused.started).resolves.toBe(false)
      expect(end).toHaveBeenCalledExactlyOnceWith({ kind: 'host-lost', restartBlocked: true }, 'never-started')
      expect(forks).toHaveLength(6)
    } finally {
      vi.useRealTimers()
    }
  })

  it('beendet beim Herunterfahren jeden laufenden Helfer und jedes Terminal', () => {
    const terminals = [port.spawn(request), port.spawn(request), port.spawn(request)].map(watch)
    port.shutdown()
    for (const index of [0, 1, 2]) {
      expect(requests(helper(index), 'shutdown')).toHaveLength(1)
      expect(helper(index).kill).toHaveBeenCalled()
    }
    expect(terminals.map(({ exits }) => exits)).toEqual([
      [{ kind: 'host-lost' }],
      [{ kind: 'host-lost' }],
      [{ kind: 'host-lost' }]
    ])
  })
})
