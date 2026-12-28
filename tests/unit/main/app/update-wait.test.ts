import { expect, it, vi } from 'vitest'
import { waitForUpdate } from '@src/main/app/update-parts'
import { deferred } from '@tests/support/deferred'

it('zeigt den Grund erst bei längerer Prüfung und schließt den Hinweis nach der Antwort', async () => {
  vi.useFakeTimers()
  try {
    const running = deferred<void>()
    const show = vi.fn(async (_text: string, _signal: AbortSignal) => {})
    const log = { warn: vi.fn() }
    await waitForUpdate(Promise.resolve(), show, log)
    const pending = waitForUpdate(running.promise, show, log)
    await vi.advanceTimersByTimeAsync(1199)
    expect(show).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(show).toHaveBeenCalledOnce()
    const [message, signal] = show.mock.calls[0]!
    expect(message).toContain('Installationsordner')
    expect(signal.aborted).toBe(false)
    running.resolve()
    await pending
    expect(signal.aborted).toBe(true)
  } finally {
    vi.useRealTimers()
  }
})
