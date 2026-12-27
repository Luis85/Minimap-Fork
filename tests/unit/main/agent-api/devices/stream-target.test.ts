import { afterEach, expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { absolutePath } from '@src/shared/brands'
import { counterStream } from '@tests/fakes/agent-stream'
import { follow } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

afterEach(() => vi.useRealTimers())

function setup() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const count = vi.getTimerCount()
  const source = counterStream()
  const stop = vi.fn()
  const stopAccess = vi.fn()
  const allowed = vi.fn(async () => true)
  const operation = { ...follow, id: 'sessions.timeline' } as const
  const gate = createAgentApiGate({
    devices: { recognize: () => ({ id: 'Gerät', control: false, start: false }), onChange: () => stop },
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose: stopAccess }) },
    operations: [operation] as const,
    handlers: { 'sessions.timeline': { device: true, scope: callerScope, open: async () => source } }
  })
  const device = gate.forDevice('gekoppelt', {
    session: () => absolutePath('/a'),
    project: () => undefined,
    hasWindow: () => true,
    allowed
  })
  const subscribe = () => device.subscribe(operation.id, { session: 'A' })
  async function open() {
    const stream = await subscribe()
    if ('reason' in stream) throw new Error(stream.reason)
    expect(source.subscribers()).toBe(1)
    return stream[Symbol.asyncIterator]()
  }
  function closed() {
    expect(source.subscribers()).toBe(0)
    expect(stop).toHaveBeenCalledOnce()
    expect(stopAccess).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(count)
  }
  return { source, allowed, subscribe, open, closed }
}

it('schließt eine gerade angemeldete Quelle, wenn das Ziel vor Rückgabe gesperrt ist', async () => {
  const { subscribe, allowed, source, closed } = setup()
  allowed.mockImplementation(async () => source.subscribers() === 0)
  expect(await subscribe()).toEqual({ reason: 'outside-scope' })
  expect(allowed).toHaveReturnedTimes(2)
  closed()
})

it.each(['Momentaufnahme', 'Änderung'])('liefert die %s nach Sperrung des Ziels nicht aus', async (kind) => {
  const { open, allowed, source, closed } = setup()
  const stream = await open()
  if (kind === 'Änderung') {
    expect(await stream.next()).toMatchObject({ value: { snapshot: { count: 0 } } })
    source.add(1, 'privat')
  }
  allowed.mockResolvedValue(false)
  expect(await stream.next()).toEqual({ done: false, value: { reason: 'outside-scope' } })
  closed()
  expect((await stream.next()).done).toBe(true)
})

it('Abbestellen löst auch eine wartende Zielprüfung und gibt die Quelle frei', async () => {
  const { open, allowed, closed } = setup()
  const stream = await open()
  const checking = deferred<void>()
  allowed.mockImplementation(() => {
    checking.resolve()
    return new Promise<boolean>(() => {})
  })
  const next = stream.next()
  await checking.promise
  await stream.return?.()
  expect(await next).toEqual({ done: false, value: { ended: true } })
  closed()
})
