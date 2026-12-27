/**
 * Die drei Regeln je Register von Erteilungen (E136, app-rahmen/143), über echten Dateien: Es liegt nur im Profil, nur der
 * Besitzer erteilt, und unlesbar heißt nichts erteilt. Welche Register es gibt, steht in `registers.ts`.
 */
import { existsSync, mkdirSync, mkdtempSync, copyFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { callerScope, createAccessRegister, createAgentApiGate, createContributedOperations } from '@src/main/agent-api'
import { holderOf } from '@src/shared/agent-api/caller'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { traitsOf, type AgentOperation } from '@src/shared/agent-api/define-operation'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { absolutePath } from '@src/shared/brands'
import { CLIENT_KINDS } from '@src/shared/contract/define'
import type { Connection } from '@src/main/ports/connection'
import { coreSettings } from '@src/shared/setting-definitions/core'
import { SETTINGS } from '@src/shared/settings'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { recordingEvents } from '@tests/fakes/event-sink'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'
import { GRANT_REGISTERS, registersNamedIn, type GrantRegisterName } from './registers'
import { WORLDS } from './worlds'

// Jeder Fall schreibt auf die Platte; unter Last dauert das mehrere Sekunden.
vi.setConfig({ testTimeout: 20_000 })

const NAMES = Object.keys(GRANT_REGISTERS) as GrantRegisterName[]
let root = ''
const folder = (name: string) => {
  const path = join(root, name)
  mkdirSync(path, { recursive: true })
  return path
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'grant-registers-'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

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
})

describe.each(NAMES)('%s', (name) => {
  const { file } = GRANT_REGISTERS[name]

  it('liegt nur im Profil: Eine gleichnamige Datei im Projekt bleibt ohne Wirkung', async () => {
    const [profile, empty, project] = [folder('profil'), folder('leer'), folder('projekt')]
    const world = WORLDS[name](absolutePath(project))
    await world.grant(profile)
    expect(existsSync(join(profile, file))).toBe(true)
    for (const place of ['', '.minimap', '.scratch']) {
      const copy = join(project, place, file)
      mkdirSync(dirname(copy), { recursive: true })
      copyFileSync(join(profile, file), copy)
    }
    expect(await world.takesEffect(empty)).toBe(false)
    expect(await world.takesEffect(profile)).toBe(true)
  })

  it.each<[string, (path: string) => void]>([
    ['kein JSON', (path) => writeFileSync(path, '{')],
    ['leer', (path) => writeFileSync(path, '')],
    [
      'JSON in falscher Form',
      (path) =>
        writeFileSync(path, JSON.stringify({ version: 1, format: 1, projects: 3, entries: 3, jobs: 3, grants: 3 }))
    ],
    ['neuere Fassung', (path) => writeFileSync(path, JSON.stringify({ version: 99 }))],
    ['nicht lesbar', (path) => (rmSync(path), mkdirSync(path))]
  ])('unlesbar heißt nichts erteilt: %s', async (_damage, damage) => {
    const profile = folder('profil')
    const world = WORLDS[name](absolutePath(folder('projekt')))
    await world.grant(profile)
    damage(join(profile, file))
    expect(await world.takesEffect(profile)).toBe(false)
  })
})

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
const ownRun = { ...ownAgent, run: { provider: 'claude', workdir: U, runId: 'r1' } } as const

describe('Erteilen und Erweitern nimmt jedes Register nur vom Besitzer an', () => {
  const ways = NAMES.map((name) => ({ name, granting: GRANT_REGISTERS[name].granting }))
  const operations = ways.flatMap(({ name, granting }) =>
    'operation' in granting ? [[name, granting.operation] as const] : []
  )
  const entries = ways.flatMap(({ name, granting }) => ('entry' in granting ? [[name, granting.entry] as const] : []))

  it.each(operations)('%s: Agent, Lauf, Client und Erweiterung bekommen human-only', async (_name, operation) => {
    const { gate, ran } = gateOver(operation)
    for (const caller of [ownAgent, ownRun, codex])
      expect(await gate.answer({ operation: operation.id, caller, input: {} })).toEqual({ reason: 'human-only' })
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
