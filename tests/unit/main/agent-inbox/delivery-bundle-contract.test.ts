/** Was für jedes Bündel gilt, gleich welcher Anbieter es ausführt (agent-inbox/55). */
import { describe, expect, it, vi } from 'vitest'
import type { AccountHold } from '@src/main/ports/unattended-account'
import { inboxProviders } from '@tests/fakes/provider-turns'
import { deliveryBench, wait } from './delivery-bench.testutil'
import { message } from './delivery-fixture'

const together = { quietMs: 0, longestMs: 0, count: 20, bytes: 20_000 }

describe.each(inboxProviders)('Bündel über $provider', (provider) => {
  const build = deliveryBench(provider)

  it('führt am offenen Limit die Nachricht aus, die der Mensch wählt, auch wenn nicht alles hineinpasst', async () => {
    const hold: AccountHold = { reason: 'rate-limited', open: true }
    const accounts = { of: () => undefined, stopIn: () => undefined, hold: async () => hold }
    const { cli, engine, post, states } = await build([], { accounts, bundling: together })
    await post([1, 2, 3, 4, 5].map((number) => message(number, { body: `${number}`.repeat(9_000) })))
    const waits = 'blocked:rate-limited'
    expect(states()).toEqual([waits, waits, waits, waits, waits])
    expect(await engine.control({ id: engine.snapshot().deliveries[4]!.id, action: 'retry' })).toEqual({ ok: true })
    await vi.waitFor(() => expect(states()[4]).toBe('completed'), wait)
    expect(states()).toEqual(['completed', waits, waits, waits, 'completed'])
    expect(cli.seen).toHaveLength(1)
  })
})
