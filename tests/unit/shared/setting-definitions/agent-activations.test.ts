import { expect, expectTypeOf, it } from 'vitest'
import type { GrantLevel } from '@src/shared/agent-api/access'
import {
  AGENT_ACTIVATIONS,
  agentActivationSettings,
  type AgentActivation
} from '@src/shared/setting-definitions/agent-activations'
import { storageOf } from '@src/shared/setting-definitions/definition'
import { acceptedValue, readSetting } from '@src/shared/setting-definitions/read'

const definition = agentActivationSettings[AGENT_ACTIVATIONS]
const entry = { revision: 'a0'.repeat(32), level: 'see' } as const
const valid = { 'agent:reviewer': entry }

it('trägt Rechte im lokalen Profil je Ordner und gewährt ohne lesbaren Wert nichts', () => {
  expect(storageOf(definition)).toBe('local')
  expect(definition.rights).toBe(true)
  expect(readSetting(definition, 'missing')).toEqual({ value: {}, source: 'default' })
  expect(readSetting(definition, 'unreadable')).toEqual({ value: {}, source: 'strictest', invalid: true })
})

it('speichert genau Revision und Stufe je Agent', () => {
  expectTypeOf<AgentActivation['level']>().toEqualTypeOf<GrantLevel>()
  const value = {
    ...valid,
    'agent:team-2': { ...entry, level: 'control' },
    'agent:constructor': { ...entry, level: 'view' }
  }
  expect(acceptedValue(definition, value)).toEqual({ value })
  expect(readSetting(definition, { value })).toEqual({ value, source: 'stored' })
})

it.each([
  { 'agent:minimap': entry },
  { 'agent:un--klar': entry },
  { ['agent:' + 'a'.repeat(101)]: entry },
  { 'client:other': entry },
  { 'agent:other': { ...entry, level: 'off' } },
  { 'agent:other': { ...entry, revision: 'a'.repeat(63) } },
  { 'agent:other': { ...entry, revision: 'x'.repeat(64) } },
  { 'agent:other': { ...entry, disabled: true } }
])('verwirft bei einem ungültigen Eintrag die ganze Freigabe (%#)', (broken) => {
  const value = { ...valid, ...broken }
  expect(acceptedValue(definition, value)).toBeUndefined()
  expect(readSetting(definition, { value })).toEqual({ value: {}, source: 'strictest', invalid: true })
})
