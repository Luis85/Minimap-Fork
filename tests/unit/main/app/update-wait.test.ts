import { expect, it, vi } from 'vitest'
import { waitForUpdate } from '@src/main/app/update-parts'
import { deferred } from '@tests/support/deferred'

it('zeigt den Grund erst bei längerer Prüfung und wartet nach dem Abbruchsignal auf das Schließen', async () => {
  vi.useFakeTimers()
  try {
    const running = deferred<void>()
    const closed = deferred<void>()
    const finished = vi.fn()
    const show = vi.fn((_text: string, _signal: AbortSignal) => closed.promise)
    const log = { warn: vi.fn() }
    await waitForUpdate(Promise.resolve(), show, log)
    const pending = waitForUpdate(running.promise, show, log).then(finished)
    await vi.advanceTimersByTimeAsync(1199)
    expect(show).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(show).toHaveBeenCalledOnce()
    const [message, signal] = show.mock.calls[0]!
    expect(message).toContain('Installationsordner')
    expect(signal.aborted).toBe(false)
    running.resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(signal.aborted).toBe(true)
    expect(finished).not.toHaveBeenCalled()
    closed.resolve()
    await pending
    expect(finished).toHaveBeenCalledOnce()
    expect(log.warn).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('protokolliert einen fehlgeschlagenen Hinweis einmal und wartet weiter auf die Prozessprüfung', async () => {
  vi.useFakeTimers()
  try {
    const running = deferred<void>()
    const log = { warn: vi.fn() }
    const show = vi.fn().mockRejectedValue(new Error('Dialog nicht verfügbar'))
    const finished = vi.fn()
    const pending = waitForUpdate(running.promise, show, log).then(finished)
    await vi.advanceTimersByTimeAsync(1200)
    expect(log.warn).toHaveBeenCalledWith('updates.wait', {})
    expect(finished).not.toHaveBeenCalled()
    running.resolve()
    await pending
    expect(finished).toHaveBeenCalledOnce()
    expect(log.warn).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})
