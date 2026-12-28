/** Ein neuer Zustellversuch braucht eine eigene Zustimmung zum Abschalten, selbst in derselben Session. */
import { expect, it, vi } from 'vitest'
import { createInboxDelivery } from '@src/main/agent-inbox/delivery-service'
import { absolutePath } from '@src/shared/brands'
import { deferred } from '@tests/support/deferred'
import { fixtureRuntime, message, noReply, snapshot } from './delivery-fixture'

it('die Wiederholung derselben Inbox-Zeile hat eine neue Kennung', async () => {
  const root = absolutePath('/projekt')
  const first = deferred<void>()
  const second = deferred<void>()
  let attempt = 0
  const delivery = createInboxDelivery({
    ...fixtureRuntime({
      async *startTurn(input) {
        attempt++
        yield { kind: 'session-bound', sessionId: input.session.id }
        if (attempt === 1) {
          await first.promise
          yield { kind: 'failure', reason: 'offline' }
        } else {
          await second.promise
          yield noReply
        }
      }
    }),
    openJournal: async () => ({ lines: [], append: async () => ({ ok: true }), close: vi.fn() }),
    watchInbox: () => ({ dispose: vi.fn(), read: async () => snapshot([message(1)]) }),
    log: { error: vi.fn() }
  })
  const subscription = delivery.subscribe(root, vi.fn())
  try {
    await vi.waitFor(() => expect(attempt).toBe(1))
    const keys = delivery.runningKeys()
    expect(keys).toHaveLength(1)
    first.resolve()
    await vi.waitFor(async () => expect((await delivery.read(root)).deliveries[0]?.status).toBe('failed'))
    const [row] = (await delivery.read(root)).deliveries
    if (!row) throw new Error('Zustellung fehlt')
    expect(await delivery.control(root, { id: row.id, action: 'retry' })).toEqual({ ok: true })
    await vi.waitFor(() => expect(attempt).toBe(2))
    expect(delivery.runningKeys()).toHaveLength(1)
    expect(delivery.runningKeys()).not.toEqual(keys)
    second.resolve()
    await vi.waitFor(() => expect(delivery.runningKeys()).toEqual([]))
  } finally {
    first.resolve()
    second.resolve()
    subscription.dispose()
    await delivery.shutdown()
  }
})
