import { vi } from 'vitest'
import type { DeliveryRuntime } from '@src/main/agent-inbox/delivery-turn'
import { uid } from '@tests/fakes/inbox-snapshot'
export { message, snapshot, names, uid } from '@tests/fakes/inbox-snapshot'

export const noReply = { kind: 'result', decision: { kind: 'no_reply' } } as const

export function fixtureRuntime(
  startTurn: DeliveryRuntime['provider']['turns'] = {
    async *startTurn() {
      yield noReply
    }
  }
) {
  let next = 1_000
  return {
    now: () => 10_000,
    uuid: () => uid(next++),
    provider: { turns: startTurn, authStatus: vi.fn(async () => 'signed-in' as const) }
  }
}
