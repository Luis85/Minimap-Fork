/**
 * Die drei Regeln je Register von Erteilungen (E136, app-rahmen/143), über echten Dateien: Es liegt nur im Profil, nur der
 * Besitzer erteilt, und unlesbar heißt nichts erteilt. Welche Register es gibt, steht in `tests/support/grant-registers/registers.ts`.
 */
import { existsSync } from 'node:fs'
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { callerScope, createAccessRegister, createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { deviceOperations } from '@src/main/agent-api/device-admission'
import { holderOf } from '@src/shared/agent-api/caller'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { traitsOf, type AgentOperation } from '@src/shared/agent-api/define-operation'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { CLIENT_KINDS } from '@src/shared/contract/define'
import type { Connection } from '@src/main/ports/connection'
import { coreSettings } from '@src/shared/setting-definitions/core'
import { SETTINGS } from '@src/shared/settings'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { recordingEvents } from '@tests/fakes/event-sink'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'
import {
  CHECKED_IN_EXTENSION,
  GRANT_REGISTERS,
  registersNamedIn,
  type CoreRegisterName,
  type GrantRegisterName
} from '@tests/support/grant-registers/registers'
import { describeRegister } from '@tests/support/grant-registers/rules'
import { WORLDS } from './worlds'

const NAMES = Object.keys(GRANT_REGISTERS) as GrantRegisterName[]

it('die Liste nennt die sieben Register mit Datei und Eigentümer', () => {
  expect(Object.values(GRANT_REGISTERS).map(({ file }) => file.replace(/-[0-9a-f-]{36}/, '-<id>'))).toEqual([
    'workflow-policy.json',
    'workflow-triggers.json',
    'native-automations.json',
    'extension-tools.json',
    'inbox-access-<id>.json',
    'agent-api/clients.json',
    'mcp-endpoint/token'
  ])
  for (const { owner } of Object.values(GRANT_REGISTERS)) expect(existsSync(owner), owner).toBe(true)
  for (const file of Object.values(CHECKED_IN_EXTENSION)) expect(existsSync(file), file).toBe(true)
})

for (const [name, worldOf] of Object.entries(WORLDS)) describeRegister(name as CoreRegisterName, worldOf)

/** Das Tor über einer Operation: Agent und Client haben „Steuern“, die Erweiterung nennt sie unter `calls`. */
function gateOver(operation: AgentOperation) {
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const ran = vi.fn(async () => ({ reason: 'operation-failed' as const }))
  const contributed = createContributedOperations([])
  contributed.add({
    extension: { id: 'demo', calls: [operation.id] },
    handlers: {},
    enabled: () => true,
    onChange: () => ({ dispose: () => {} })
  })
  const handlers = { [operation.id]: { scope: callerScope, run: ran } } as never
  const gate = createAgentApiGate({ operations: [operation], handlers, access, contributed, isOpen: () => true })
  for (const caller of [ownAgent, codex]) access.grant(holderOf(caller), U, 'control', 'app')
  return { gate, ran }
}
const device = { kind: 'device', id: 'phone', control: true, start: true, environment: U } as const
const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'r1' } } as const

describe('Erteilen und Erweitern nimmt jedes Register nur vom Besitzer an', () => {
  const ways = NAMES.map((name) => ({ name, granting: GRANT_REGISTERS[name].granting }))
  const operations = ways.flatMap(({ name, granting }) =>
    'operation' in granting ? [[name, granting.operation] as const] : []
  )
  const entries = ways.flatMap(({ name, granting }) => ('entry' in granting ? [[name, granting.entry] as const] : []))

  it.each(operations)('%s: Agent, Lauf, Client, Gerät und Erweiterung kommen nicht durch', async (_name, operation) => {
    const { gate, ran } = gateOver(operation)
    for (const caller of [ownAgent, ownRun, codex])
      expect(await gate.answer({ operation: operation.id, caller, input: {} })).toEqual({ reason: 'human-only' })
    // Ein Gerät erreicht nur seinen eigenen Eingang (E149); an dieser Tür schließt es schon der Typ aus.
    expect(await gate.answer({ operation: operation.id, caller: device as never, input: {} })).toEqual({
      reason: 'no-access'
    })
    expect(deviceOperations).not.toContain(operation.id)
    const { call } = gate.forExtension('demo')
    expect(await call(operation.id, {}, { environment: U })).toEqual({ reason: 'human-only' })
    expect(ran).not.toHaveBeenCalled()
  })

  it.each(entries)('%s: Nur ein Fenster erreicht den Eintrag', async (_name, entry) => {
    const heard = vi.fn()
    const route = routeHarness<Connection>((router) => void router.handle(entry, heard as never))
    for (const kind of CLIENT_KINDS)
      if (kind !== 'window')
        await expect(route.call(entry, undefined as never, fakeConnection('fremd', kind))).rejects.toMatchObject({
          failure: { kind: 'refused' }
        })
    expect(heard).not.toHaveBeenCalled()
    // Dieselbe Anfrage aus einem Fenster kommt bis zur Prüfung der Eingabe oder zum Handler.
    const fromWindow = await route.call(entry, undefined as never, fakePage(1)).catch((error: unknown) => error)
    expect(fromWindow).not.toMatchObject({ failure: { kind: 'refused' } })
  })

  it('eine Operation, die ein anderer rufen darf, nennt keines der Register', () => {
    const forOthers = AGENT_OPERATIONS.filter((operation) => !traitsOf(operation).humanOnly)
    expect(registersNamedIn(forOthers.map(({ id }) => id))).toEqual([])
  })

  it('Werkzeuge der Erweiterungen: Der Start über den Katalog kennt keine Erweiterung', () => {
    const start = { kind: 'terminal', provider: 'claude' }
    expect(v.is(sessionsStart.input, start)).toBe(true)
    expect(v.is(sessionsStart.input, { ...start, extension: { id: 'zaehler', place: 'folder' } })).toBe(false)
  })
})

describe('Kein Register ist eine Einstellung', () => {
  it('weder die Definitionen des Kerns noch die Schlüssel aus `settings.ts` nennen eines', () => {
    expect(registersNamedIn([...Object.keys(coreSettings), ...Object.keys(SETTINGS)])).toEqual([])
  })

  it('die Prüfung erkennt jedes in jeder Schreibweise', () => {
    const keys = ['core.workflowPolicy', 'workflow-triggers.json', 'core.nativeAutomations', 'extension-tools.json']
    const more = ['inbox-access-<id>.json', 'agent-api/clients.json', 'mcp-endpoint/token']
    expect(registersNamedIn([...keys, ...more])).toEqual(NAMES)
    expect(registersNamedIn(['core.agentApiAccess', 'core.mcpEndpointAutoStart', 'core.workflowLayout'])).toEqual([])
  })
})
