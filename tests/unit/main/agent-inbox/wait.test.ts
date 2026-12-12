import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { waitForEvent } from '@src/main/agent-inbox/wait'
describe('Ereignisgebundene Antwortfrist', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  function setup() {
    const connection = new AbortController()
    let wake = () => {}
    const close = vi.fn()
    const check = vi.fn(
      async (): Promise<{ value: { message_id: string } } | { reason: 'revoked' } | undefined> => undefined
    )
    const result = waitForEvent(
      5000,
      connection.signal,
      (listener) => {
        wake = listener
        return close
      },
      check
    )
    return { connection, check, wake, close, result }
  }
  it('liest nur bei Ereignissen und räumt nach Antwort auf', async () => {
    const { check, wake, close, result } = setup()
    await vi.advanceTimersByTimeAsync(4000)
    expect(check).toHaveBeenCalledTimes(1)
    check.mockResolvedValueOnce({ value: { message_id: 'antwort' } })
    wake()
    expect(await result).toEqual({ value: { message_id: 'antwort' } })
    expect(close).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('beendet bei Ablauf, Widerruf und Trennung ohne Polling', async () => {
    const timeout = setup()
    await vi.advanceTimersByTimeAsync(5000)
    expect(await timeout.result).toEqual({ reason: 'expired' })
    expect(timeout.check).toHaveBeenCalledTimes(1)
    const other = setup()
    other.connection.abort()
    expect(await other.result).toEqual({ reason: 'unavailable' })
    const revoked = setup()
    revoked.check.mockResolvedValueOnce({ reason: 'revoked' })
    revoked.wake()
    expect(await revoked.result).toEqual({ reason: 'revoked' })
    for (const test of [timeout, other, revoked]) expect(test.close).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})
