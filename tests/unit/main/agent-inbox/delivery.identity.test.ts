/** Ein neuer Zustellversuch braucht eine eigene Zustimmung zum Abschalten, selbst in derselben Session. */
import { expect, it, vi } from 'vitest'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { DeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { createInboxDelivery } from '@src/main/agent-inbox/delivery-service'
import type { TurnInput } from '@src/shared/agent-provider'
import { absolutePath } from '@src/shared/brands'
import { deferred } from '@tests/support/deferred'
import { deliveryProgress, fixtureRuntime, message, noReply, snapshot } from './delivery-fixture'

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

it('nach verlorenem Verlauf braucht der neue Zug derselben Zustellung eine neue Zustimmung', async () => {
  const calls: { input: TurnInput; keys: symbol[] }[] = []
  const runtime = fixtureRuntime({
    async *startTurn(input) {
      calls.push({ input, keys: engine.runningKeys() })
      if (input.session.kind === 'resume') yield { kind: 'failure', reason: 'session-not-found' }
      else yield noReply
    }
  })
  const journal = new DeliveryJournal(
    { lines: [], append: async () => ({ ok: true }), close: async () => {} },
    () => {}
  )
  const { publish, completed } = deliveryProgress()
  const engine = new DeliveryEngine(absolutePath('/projekt'), journal, runtime, publish)
  try {
    await engine.initialize()
    engine.resume()
    await engine.observe(snapshot([message(1)]))
    await completed(0)
    await engine.observe(snapshot([message(1), message(2)]))
    await completed(1)
    expect(calls.map(({ input }) => input.session.kind)).toEqual(['new', 'resume', 'new'])
    const [, resumed, rebuilt] = calls
    expect(rebuilt?.input.deliveryId).toBe(resumed?.input.deliveryId)
    expect(rebuilt?.input.session.id).not.toBe(resumed?.input.session.id)
    expect(rebuilt?.input.runId).not.toBe(resumed?.input.runId)
    expect(resumed?.keys).toHaveLength(1)
    expect(rebuilt?.keys).toHaveLength(1)
    expect(rebuilt?.keys).not.toEqual(resumed?.keys)
  } finally {
    await engine.close()
  }
})
