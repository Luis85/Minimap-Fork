import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setupHost } from './host-fakes'
import { lateExitReader } from '@src/main/adapters/node-pty/win32/exit-code'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('liest nur bei der festgelegten Version am ursprünglichen Agenten nach', () => {
  const agent: { exitCode: unknown } = { exitCode: '0' }
  const pty = { _agent: agent }
  const read = lateExitReader(pty, '1.2.0-beta.19')
  expect(read?.()).toBeUndefined()
  pty._agent = { exitCode: 0 }
  agent.exitCode = 23
  expect(read?.()).toBe(23)
  expect(lateExitReader(pty, '1.2.0-beta.20')).toBeUndefined()
  expect(lateExitReader({}, '1.2.0-beta.19')).toBeUndefined()
  Object.defineProperty(agent, 'exitCode', {
    get: () => {
      throw new Error('nicht lesbar')
    }
  })
  expect(read?.()).toBeUndefined()
})

it.each([0, 23])('wartet nach dem Schließen des Sockets auf Code %i derselben PTY', (code) => {
  const { start, ptys, sent, host, killProcess } = setupHost(() => 111)
  start(1)
  start(2)
  const first = ptys[0]!
  first.output('bereit')
  first.end(undefined)
  expect(sent.at(-1)).toEqual({ kind: 'data', id: 1, data: 'bereit' })
  host.handle({ kind: 'force', id: 1 })
  expect(killProcess).not.toHaveBeenCalled()
  ptys[1]!.end(7)
  vi.advanceTimersByTime(35)
  first.lateExitCode.mockReturnValue(code)
  vi.advanceTimersByTime(1000)
  expect(sent.filter((message) => message.kind === 'exit')).toEqual([
    { kind: 'exit', id: 2, exitCode: 7, beforeOutput: true, killed: false },
    { kind: 'exit', id: 1, exitCode: code, beforeOutput: false, killed: false }
  ])
})

it('gibt bei dauerhaft fehlendem Nachweis kein Prozessende vor und meldet nur einmal', () => {
  const { start, ptys, sent } = setupHost()
  start(1)
  const first = ptys[0]!
  first.lateExitCode.mockReturnValue(NaN)
  first.end(undefined)
  vi.advanceTimersByTime(1000)
  first.lateExitCode.mockReturnValue(0)
  first.end(0)
  vi.advanceTimersByTime(1000)
  expect(sent).toEqual([
    { kind: 'started', id: 1 },
    { kind: 'exit-unconfirmed', id: 1 }
  ])
  expect(vi.getTimerCount()).toBe(0)
})

it('übernimmt ein Signal auch bei nachgereichtem Code', () => {
  const { start, ptys, sent } = setupHost()
  start(1)
  ptys[0]!.end(undefined, 15)
  ptys[0]!.lateExitCode.mockReturnValue(0)
  vi.advanceTimersByTime(1000)
  expect(sent.at(-1)).toMatchObject({ kind: 'exit', exitCode: 0, signal: 15 })
})
