import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DeliveryInput } from '@src/main/agent-inbox/delivery-input'
import { DeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { createReprojection } from '@src/main/agent-inbox/delivery-reprojection'
import type { InboxDispatch } from '@src/main/agent-inbox/dispatch'
import { absolutePath } from '@src/shared/brands'
import { message, snapshot, uid } from './delivery-fixture'

const minutes = 60_000
let result: Awaited<ReturnType<InboxDispatch['reconcile']>>
let enabled: boolean
const reconcile = vi.fn<InboxDispatch['reconcile']>()
const changed = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  result = 'unsettled'
  enabled = true
  reconcile.mockReset().mockImplementation(async () => result)
  changed.mockReset()
})
afterEach(() => {
  vi.useRealTimers()
})

function projection() {
  const input = new DeliveryInput(snapshot([{ ...message(1), schemaVersion: 2 }]))
  const dispatch: Pick<InboxDispatch, 'reconcile'> = { reconcile }
  const one: ReturnType<typeof createReprojection> = createReprojection(
    {
      root: absolutePath('/projekt'),
      journal: new DeliveryJournal({ lines: [], append: async () => ({ ok: true }), close: async () => {} }, () => {}),
      runtime: { dispatch: dispatch as InboxDispatch, uuid: () => uid(1) },
      input: () => input,
      enabled: () => enabled,
      now: () => 0
    },
    { changed, refresh: () => one.run() }
  )
  return one
}

it('fragt bei einer dauerhaften Sperre mit wachsendem Abstand und überlässt es dann dem Takt der Zustellung', async () => {
  await projection().run()
  const asked: number[] = []
  for (let second = 1; second <= 600; second++) {
    const before = reconcile.mock.calls.length
    await vi.advanceTimersByTimeAsync(1_000)
    if (reconcile.mock.calls.length > before) asked.push(second)
  }
  expect(asked).toEqual([1, 3, 7, 15, 31])
  expect(changed).not.toHaveBeenCalled()
})

it('hört nach dem ersten gelungenen Abgleich auf und beginnt bei der nächsten Sperre von vorn', async () => {
  const one = projection()
  await one.run()
  // Der Takt kommt dem Termin zuvor: Ein Termin bleibt es, und danach keiner mehr.
  await one.run()
  result = 'changed'
  await vi.advanceTimersByTimeAsync(1_000)
  expect(reconcile).toHaveBeenCalledTimes(3)
  expect(changed).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(10 * minutes)
  expect(reconcile).toHaveBeenCalledTimes(3)
  result = 'unsettled'
  await one.run()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(reconcile).toHaveBeenCalledTimes(5)
})

it('setzt nach dem Abschalten keinen Termin mehr, auch nicht aus einem noch laufenden Abgleich', async () => {
  const one = projection()
  await one.run()
  one.stop()
  await vi.advanceTimersByTimeAsync(10 * minutes)
  expect(reconcile).toHaveBeenCalledOnce()
  const running = one.run()
  enabled = false
  one.stop()
  await running
  await vi.advanceTimersByTimeAsync(10 * minutes)
  expect(reconcile).toHaveBeenCalledTimes(2)
})
