import { afterEach, expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { counterStream } from '@tests/fakes/agent-stream'
import { follow } from '@tests/support/agent-api-example'

afterEach(() => vi.useRealTimers())

it('aktualisiert bei einem ruhenden Strom nur die Sichtung bis zum Ende', async () => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] })
  const journal = { seen: vi.fn(), record: vi.fn(), read: vi.fn() }
  const watch = { ...follow, id: 'sessions.watch', wholeProfile: true } as const
  const gate = createAgentApiGate({
    devices: { recognize: () => ({ id: 'Gerät', control: false, start: false }), onChange: () => () => {} },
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
  await vi.advanceTimersByTimeAsync(60_000)
  expect(journal.seen).toHaveBeenCalledTimes(2)
  await stream.return?.()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(journal.seen).toHaveBeenCalledTimes(2)
  expect(journal.record).not.toHaveBeenCalled()
})
