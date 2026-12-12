import { expect, it } from 'vitest'
import { authorized, routeRecipients } from '@src/main/agent-inbox/delivery-policy'
import { DeliveryInput } from '@src/main/agent-inbox/delivery-input'
import { message, snapshot } from './delivery-fixture'

it('ignoriert Selbstadressierung, Status, nicht angeforderte Antworten und Archive', () => {
  const sending = message(1, { from: 'agent:architekt', to: ['agent:architekt', 'agent:tester'] })
  const thread = snapshot([sending]).threads[0]!
  expect(routeRecipients(sending, thread)).toEqual(['tester'])
  expect(routeRecipients({ ...sending, kind: 'response' }, thread)).toEqual([])
  expect(routeRecipients({ ...sending, from: 'human:owner', kind: 'response' }, thread)).toEqual([
    'architekt',
    'tester'
  ])
  expect(routeRecipients({ ...sending, kind: 'status' }, thread)).toEqual([])
  expect(routeRecipients({ ...sending, expectsResponse: false }, thread)).toEqual([])
  expect(routeRecipients(sending, { ...thread, lifecycle: 'archived' })).toEqual([])
})

it('erteilt einer lokalen V2-Nachricht von human:owner keine Startfreigabe über V1', () => {
  const first = message(1)
  const { profiles, threads } = snapshot([first])
  const thread = threads[0]!
  const profile = profiles[0]!
  expect(authorized(first, thread, profile, profiles, [], null)).toBe(true)
  expect(authorized({ ...first, schemaVersion: 2 }, thread, profile, profiles, [], null)).toBe(false)
  expect(authorized(first, { ...thread, schemaVersion: 2 }, profile, profiles, [], null)).toBe(false)
  expect(authorized(first, thread, { ...profile, schemaVersion: 2 }, profiles, [], null)).toBe(false)
  expect(authorized(first, thread, { ...profile, provider: 'mailbox' }, profiles, [], null)).toBe(false)
})

it('übernimmt ungeprüfte V2-Dateien weder als V1-Kettenwurzel noch als Ergebnis', () => {
  const legacy = message(1)
  const unverified = message(2, { schemaVersion: 2 })
  const source = snapshot([legacy, unverified])
  expect([...new DeliveryInput(source).messages.keys()]).toEqual([legacy.id])
  source.threads[0]!.schemaVersion = 2
  expect(new DeliveryInput(source).messages.size).toBe(0)
})
