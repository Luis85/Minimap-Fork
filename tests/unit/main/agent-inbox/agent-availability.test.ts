import { it, expect } from 'vitest'
import { emptyDeliverySnapshot } from '@src/main/agent-inbox/delivery-service'
import { agentAvailability } from '@src/main/agent-inbox/agent-availability'

it('unterscheidet Pause, Betrieb ohne Desktop und belegte Ausführung bei der Suche', () => {
  const status = { ...emptyDeliverySnapshot, journalAvailable: true }
  expect(agentAvailability('review', 'addressed', false, false, undefined)).toBe('offline')
  expect(agentAvailability('review', 'mailbox', false, false, undefined)).toBe('available')
  expect(agentAvailability('review', 'addressed', false, true, status)).toBe('available')
  expect(agentAvailability('review', 'addressed', false, true, { ...status, pausedAgents: ['review'] })).toBe('paused')
  expect(
    agentAvailability('review', 'addressed', false, true, { ...status, settings: { ...status.settings, paused: true } })
  ).toBe('paused')
  expect(agentAvailability('review', 'addressed', false, true, { ...status, authStatus: 'signed-out' })).toBe('offline')
  expect(agentAvailability('review', 'addressed', true, true, status)).toBe('busy')
  expect(agentAvailability('review', 'disabled', false, true, status)).toBe('disabled')
})
