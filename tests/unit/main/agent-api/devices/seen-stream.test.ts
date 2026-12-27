import { afterEach, expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { counterStream } from '@tests/fakes/agent-stream'
import { follow } from '@tests/support/agent-api-example'

afterEach(() => vi.useRealTimers())

it.each([true, false])(
  'aktualisiert einen ruhenden Strom nur bei gültiger Kopplung (%s) bis zum Ende',
  async (valid) => {
    let paired = true
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] })
    const journal = { seen: vi.fn(), record: vi.fn(), read: vi.fn() }
    const watch = { ...follow, id: 'sessions.watch', wholeProfile: true } as const
    const gate = createAgentApiGate({
      devices: {
        recognize: () => (paired ? { id: 'Gerät', control: false, start: false } : undefined),
        onChange: () => () => {}
      },
      deviceJournal: journal,
      operations: [watch] as const,
      handlers: { 'sessions.watch': { device: true, scope: callerScope, open: async () => counterStream() } },
      access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
    })
    const device = gate.forDevice('gekoppelt', {
      project: () => undefined,
      session: () => undefined,
      hasWindow: () => false
    })
    const result = await device.subscribe(watch.id, {})
    if ('reason' in result) throw new Error(result.reason)
    const stream = result[Symbol.asyncIterator]()
    await stream.next()
    expect(journal.seen.mock.calls).toEqual([['Gerät']])
    await vi.advanceTimersByTimeAsync(59_999)
    expect(journal.seen).toHaveBeenCalledOnce()
    paired = valid
    await vi.advanceTimersByTimeAsync(1)
    expect(journal.seen).toHaveBeenCalledTimes(valid ? 2 : 1)
    await stream.return?.()
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(journal.seen).toHaveBeenCalledTimes(valid ? 2 : 1)
    expect(journal.record).not.toHaveBeenCalled()
  }
)
