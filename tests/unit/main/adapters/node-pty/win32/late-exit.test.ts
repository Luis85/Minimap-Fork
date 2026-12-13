import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { withSocketErrors } from '@src/main/adapters/node-pty/win32/socket-errors'
import { fakeJobs, setupHost } from './host-fakes'

function closing(listed = [{ pid: 200, name: 'node.exe' }]) {
  const { events, jobs } = fakeJobs(false, listed)
  const { start, host, ptys, sent, killProcess } = setupHost(() => 200, jobs)
  start(1)
  const agent: { exitCode: number | undefined } = { exitCode: undefined }
  const pty = withSocketErrors(Object.assign(ptys[0]!, { _agent: agent }))
  const exits = () => sent.filter((message) => message.kind === 'exit')
  return { events, host, agent, pty, sent, killProcess, exits }
}

describe('Ausgabeleitung vor Prozessende (terminal/72)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('liefert alle frühen Fehlerbytes vor dem rasch bestätigten Ende, vor dem ersten ruhigen Bild', () => {
    const { agent, pty, events, exits, sent } = closing()
    const first = '\x1b[2mAttaching…\x1b[0m\r\n'
    const error = 'Fehler: keine Verbindung zur Session.\r\n'
    pty.output(first)
    pty.output(error)
    pty.end(undefined)
    expect(events).toEqual([])
    expect(exits()).toHaveLength(0)
    pty.output('nach der geschlossenen Leitung')
    pty.end(0)
    vi.advanceTimersByTime(10)
    agent.exitCode = 2
    vi.advanceTimersByTime(10)
    expect(sent.slice(-3)).toEqual([
      { kind: 'data', id: 1, data: first },
      { kind: 'data', id: 1, data: error },
      { kind: 'exit', id: 1, exitCode: 2, beforeOutput: false, killed: false }
    ])
    expect(events).toEqual(['release 200'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['force', 'shutdown'] as const)('erreicht mit %s sofort nur den Job, auch solange der Code fehlt', (kind) => {
    const { host, events, pty, killProcess, exits } = closing()
    pty.end(undefined)
    host.handle(kind === 'shutdown' ? { kind } : { kind, id: 1 })
    expect(events).toEqual(['terminate 200'])
    expect(pty.kill).not.toHaveBeenCalled()
    expect(killProcess).not.toHaveBeenCalled()
    vi.advanceTimersByTime(250)
    expect(exits()).toMatchObject([{ exitCode: undefined }])
    expect(events).toEqual(['terminate 200'])
  })

  it('hält die Frist nach kill auch bei nachträglich bestätigtem Ende und verwendet keine alte PID', () => {
    const { host, events, agent, pty, killProcess } = closing()
    pty.end(undefined)
    host.handle({ kind: 'kill', id: 1 })
    agent.exitCode = 3
    vi.advanceTimersByTime(749)
    expect(events).toEqual([])
    vi.advanceTimersByTime(1)
    expect(events).toEqual(['terminate 200'])
    expect(pty.kill).not.toHaveBeenCalled()
    expect(killProcess).not.toHaveBeenCalled()
  })

  it('gibt einen inzwischen leeren Job frei, ohne das als Prozessnachweis zu melden', () => {
    const listed = [{ pid: 200, name: 'node.exe' }]
    const { events, host, exits, pty } = closing(listed)
    pty.end(undefined)
    vi.advanceTimersByTime(250)
    expect(events).toEqual([])
    listed.length = 0
    vi.advanceTimersByTime(5000)
    host.handle({ kind: 'shutdown' })
    expect(events).toEqual(['release 200'])
    expect(vi.getTimerCount()).toBe(0)
    expect(exits()).toMatchObject([{ exitCode: undefined }])
  })

  it('behält den Job bei unlesbarer Liste für force, ohne die PTY neu zu öffnen', () => {
    const { jobs, events } = fakeJobs()
    const contain = jobs.contain
    jobs.contain = (pid) => {
      const result = contain(pid)
      if ('job' in result)
        result.job.processes = () => {
          throw new Error('Zugriff verweigert')
        }
      return result
    }
    const { start, host, ptys, killProcess } = setupHost(() => 200, jobs)
    start(1)
    ptys[0]!.end(undefined)
    vi.advanceTimersByTime(6000)
    expect(events).toEqual([])
    host.handle({ kind: 'force', id: 1 })
    expect(events).toEqual(['terminate 200'])
    expect(killProcess).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('behält nach 250 ms ohne Nachweis nur den besetzten Job bis shutdown', () => {
    const { agent, pty, host, events, exits } = closing()
    pty.end(undefined)
    vi.advanceTimersByTime(249)
    expect(exits()).toHaveLength(0)
    vi.advanceTimersByTime(1)
    expect(exits()).toMatchObject([{ exitCode: undefined }])
    expect(events).toEqual([])
    agent.exitCode = 0
    vi.advanceTimersByTime(500)
    host.handle({ kind: 'shutdown' })
    expect(events).toEqual(['terminate 200'])
    expect(exits()).toMatchObject([{ exitCode: undefined }])
    expect(vi.getTimerCount()).toBe(0)
  })
})
