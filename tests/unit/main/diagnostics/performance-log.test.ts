/** Das Leistungsprotokoll (remote-control/516): was eine Zeile misst und dass es nur schreibt, solange es an ist. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPerformanceLog } from '@src/main/diagnostics/performance-log'

const MB = 1024 * 1024
beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function setup() {
  /** `extra`: was die Uhr über die Zeitgeber hinaus vorging, also ein Stillstand. */
  const state = { extra: 0, cpu: 0 }
  const began = Date.now()
  const write = vi.fn()
  const log = createPerformanceLog({
    write,
    chats: () => 2,
    vitals: {
      now: () => Date.now() - began + state.extra,
      threadMs: () => state.cpu,
      memory: () => 890 * MB,
      free: () => 4_700 * MB
    }
  })
  return { state, write, log }
}

it('schreibt alle fünf Sekunden Last, Speicher, Chats und die längste Pause', () => {
  const { state, write, log } = setup()
  log.turn(true)
  state.cpu = 1_000
  vi.advanceTimersByTime(4_999)
  expect(write).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(write).toHaveBeenCalledExactlyOnceWith({ load: 20, memoryMb: 890, freeMb: 4_700, chats: 2, pauseMs: 0 })
  state.extra = 6_000
  vi.advanceTimersByTime(250)
  expect(write).toHaveBeenLastCalledWith(expect.objectContaining({ load: 0, pauseMs: 6_000 }))
  vi.advanceTimersByTime(5_000)
  expect(write).toHaveBeenLastCalledWith(expect.objectContaining({ pauseMs: 0 }))
})

it('schreibt doppelt eingeschaltet nur einmal und danach nichts mehr', () => {
  const { write, log } = setup()
  log.turn(true)
  log.turn(true)
  vi.advanceTimersByTime(5_000)
  expect(write).toHaveBeenCalledTimes(1)
  log.turn(false)
  log.turn(false)
  vi.advanceTimersByTime(20_000)
  expect(write).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)
})
