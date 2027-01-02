import { afterEach, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '@src/main/ports/profile-document'
import { deferred } from '@tests/support/deferred'
import { config, root, first, setup } from './routine-fixture'

afterEach(() => vi.useRealTimers())
function memory() {
  let data: Record<string, unknown> | undefined
  const file: ProfileDocument = {
    read: () => ({ ok: true, value: data }),
    update(change) {
      data = JSON.parse(JSON.stringify(change(data)))
      return { ok: true }
    }
  }
  return file
}

it('merkt sich einen manuellen Start trotz Neustart und verlorener Antwort, ohne die Quittung an das Handy zu geben', async () => {
  const file = memory()
  const one = await setup(config, { file })
  const action = { kind: 'run', ...one.target } as const
  const request = crypto.randomUUID()
  const send = (fixture: typeof one) => fixture.service.order(root, action, () => true, 'phone', request)
  await send(one)
  await vi.advanceTimersByTimeAsync(1)
  expect(one.prompts).toHaveLength(1)
  one.service.dispose()
  const next = await setup(config, { file }, true)
  const reply = await send(next)
  expect(first(reply).runs).toHaveLength(1)
  expect(JSON.stringify(reply)).not.toContain(request)
  expect(next.prompts).toHaveLength(0)
  await next.service.order(root, action, () => true, 'phone', crypto.randomUUID())
  await vi.advanceTimersByTimeAsync(1)
  expect(next.prompts).toHaveLength(1)
  next.service.dispose()
})

it('beendet bei Entkopplung sofort und startet mit einem anderen Gerät erst nach erneutem Speichern', async () => {
  const file = memory()
  let paired = true
  let change = () => {}
  const detach = vi.fn()
  const devices = {
    list: () => [...(paired ? ['phone'] : []), 'second'].map((id) => ({ id, start: true, control: true })),
    onChange: (listener: () => void) => {
      change = listener
      return detach
    }
  }
  const answer = deferred<string>()
  let signal: AbortSignal | undefined
  const f = await setup(config, {
    file,
    devices,
    readRoutineReply: async (_turns, _input, stop) => {
      signal = stop
      return answer.promise
    }
  })
  f.ticket(root)
  await vi.advanceTimersByTimeAsync(1)
  expect(signal?.aborted).toBe(false)
  paired = false
  change()
  expect(signal?.aborted).toBe(true)
  answer.resolve('Late')
  await vi.advanceTimersByTimeAsync(1)
  expect(f.publish).not.toHaveBeenCalled()
  expect(await f.service.order(root, { kind: 'list' })).toEqual({ reason: 'unavailable' })
  f.service.dispose()
  expect(detach).toHaveBeenCalledOnce()
  const other = { ...devices, list: () => [{ id: 'second', control: true, start: true }] }
  const start = await setup(config, { file, devices: other }, true, 'second')
  await vi.advanceTimersByTimeAsync(61000)
  start.ticket(root)
  await vi.advanceTimersByTimeAsync(1)
  expect(start.prompts).toHaveLength(0)
  const rows = await start.service.order(root, { kind: 'list' }, () => true, 'second')
  expect(first(rows).config.enabled).toBe(false)
  expect(first(rows).runs[0]?.status).toBe('interrupted')
  await start.service.order(root, { kind: 'save', previous: start.target, config }, () => true, 'second')
  start.ticket(root)
  await vi.advanceTimersByTimeAsync(1)
  expect(start.prompts).toHaveLength(1)
  start.service.dispose()
})

it('begrenzt auch verzögerte eigene Ereignisse und behält die Grenze beim Neustart', async () => {
  const file = memory()
  const f = await setup(config, { file })
  for (let i = 0; i < 101; i++) {
    f.ticket(root)
    await vi.advanceTimersByTimeAsync(300)
  }
  expect(f.prompts).toHaveLength(1)
  f.service.dispose()
  const next = await setup(config, { file }, true)
  next.ticket(root)
  await vi.advanceTimersByTimeAsync(1)
  expect(next.prompts).toHaveLength(0)
  for (let i = 0; i < 11; i++) {
    await vi.advanceTimersByTimeAsync(61000)
    next.ticket(root)
    await vi.advanceTimersByTimeAsync(1)
  }
  expect(next.prompts).toHaveLength(9)
  await vi.advanceTimersByTimeAsync(3600000)
  next.ticket(root)
  await vi.advanceTimersByTimeAsync(1)
  expect(next.prompts).toHaveLength(10)
  next.service.dispose()
})

it('verbraucht den Tag auch bei zurückgestellter Uhr nur einmal', async () => {
  const f = await setup({ ...config, trigger: 'daily' })
  for (const day of [2, 1, 2, 3]) {
    vi.setSystemTime(new Date(2026, 1, day, 8, 59, 59))
    await vi.advanceTimersByTimeAsync(17000)
  }
  expect(f.prompts).toHaveLength(2)
  f.service.dispose()
})
