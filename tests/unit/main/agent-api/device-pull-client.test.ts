/** Was das Handy hört, wenn es einen eigenen Check eines Pull Requests ändert (checks/21): je Antwort des Tors genau eine. */
import { describe, expect, it } from 'vitest'
import { pullClient } from '@src/main/agent-api'
import type { DeviceConnection } from '@src/main/ports/device-gate'
import type { AgentApiAnswer } from '@src/shared/agent-api/mcp-face'

const PULL = '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60'
const order = {
  pull: PULL,
  change: { kind: 'remove', name: 'lint', revision: 'r1' },
  confirmed: true
} as const
const authorized = () => true

/** `answer` ist die Antwort des Tors; der Pull Request gehört zum Projekt `p1`. */
function clientOver(answer: AgentApiAnswer) {
  const calls: unknown[][] = []
  const gate: Pick<DeviceConnection, 'call'> = {
    call: async (...call) => {
      calls.push(call)
      return answer
    }
  }
  const backend = {
    project: (id: string) => (id === PULL ? 'p1' : undefined),
    combine: () => ({ rows: [], branches: [], projects: [] })
  }
  return { calls, client: pullClient(gate as DeviceConnection, () => true, backend) }
}

describe('Tickets vom Handy aus verknüpfen', () => {
  const tickets = { pull: PULL, link: ['.scratch/a/issues/01-a.md'], unlink: [] }

  it('geht an das Projekt des Pull Requests, mit der Probe des Rechts, und nennt, wie viele es danach sind', async () => {
    const { calls, client } = clientOver({ ok: true, value: { total: 3 } })
    expect(await client.linkTickets(tickets, authorized)).toEqual({ total: 3 })
    expect(calls).toEqual([
      ['remote.link-pull-tickets', { project: 'p1', order: tickets }, { deviceCurrent: authorized }]
    ])
    expect(await client.linkTickets({ ...tickets, pull: 'fremd' }, authorized)).toEqual({ reason: 'gone' })
    expect(calls).toHaveLength(1)
  })

  it.each([
    [{ reason: 'no-ticket' }, 'no-ticket'],
    [{ reason: 'access-revoked' }, 'failed'],
    [{ ok: true, value: { anders: 1 } }, 'failed']
  ])('nennt einen Grund, den das Handy kennt (%o)', async (answer, reason) => {
    const { client } = clientOver(answer as AgentApiAnswer)
    expect(await client.linkTickets(tickets, authorized)).toEqual({ reason })
  })
})

describe('einen eigenen Check vom Handy aus ändern', () => {
  it('geht an das Projekt des Pull Requests, mit der Probe des Rechts, und sagt, ob gepusht wurde', async () => {
    const { calls, client } = clientOver({ ok: true, value: { pushed: false } })
    expect(await client.changeCheck(order, authorized)).toEqual({ pushed: false })
    expect(calls).toEqual([['remote.change-pull-check', { project: 'p1', order }, { deviceCurrent: authorized }]])
  })

  it('zu einem unbekannten Pull Request fragt es das Tor nicht', async () => {
    const { calls, client } = clientOver({ ok: true, value: { pushed: true } })
    expect(await client.changeCheck({ ...order, pull: 'fremd' }, authorized)).toEqual({ reason: 'gone' })
    expect(calls).toEqual([])
  })

  it.each([
    ['einen Grund der Operation nennt es weiter', { reason: 'pull-closed' }, 'pull-closed'],
    ['einen Grund des Tors fasst es zusammen', { reason: 'access-revoked' }, 'failed']
  ])('%s', async (_, answer, reason) => {
    const { client } = clientOver(answer as AgentApiAnswer)
    expect(await client.changeCheck(order, authorized)).toEqual({ reason })
  })

  it('eine Antwort in fremder Form ist kein Erfolg', async () => {
    const { client } = clientOver({ ok: true, value: { gepusht: true } })
    expect(await client.changeCheck(order, authorized)).not.toHaveProperty('pushed')
  })
})
