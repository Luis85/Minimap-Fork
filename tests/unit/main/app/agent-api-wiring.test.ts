/** Der Name eines Halters im Fenster des Zugriffs (agenten-zugriff/08): bei Clients der Name ihres Client-Tokens. */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { holderName } from '@src/main/app/agent-api-wiring'
import { agentIdSchema, clientIdSchema } from '@src/shared/agent-api/caller'

const clientId = v.parse(clientIdSchema, 'c1')
const clients = { list: () => [{ clientId, name: 'Codex im Terminal', environment: '/u', hint: 'mm…', createdAt: 0 }] }

describe('holderName', () => {
  it('nennt den Client mit dem Namen seines Tokens, sonst die Kennung', () => {
    const name = holderName(clients as never)
    expect(name({ kind: 'client', clientId })).toBe('Codex im Terminal')
    expect(name({ kind: 'client', clientId: v.parse(clientIdSchema, 'weg') })).toBe('weg')
    expect(name({ kind: 'agent', agentId: v.parse(agentIdSchema, 'minimap') })).toBe('minimap')
  })
})
