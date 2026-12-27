/**
 * Die Verwaltung der Client-Tokens hinter dem Rahmen `token` (agenten-zugriff/35), mit echtem Register und Bestand:
 * höchstens „Sehen“, jeder Grund aus E262 und E270 ohne Änderung, und was ein gescheitertes Schreiben bedeutet.
 */
import { pathPlatformFor } from '@src/shared/path-containment'
import { resolve } from 'node:path'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { createAccessRegister, createClientTokens, createTokenDesk, type PreGrantedAccess } from '@src/main/agent-api'
import { clientIdSchema, type AccessHolder } from '@src/shared/agent-api/caller'
import type { TokenRow } from '@src/shared/agent-api/client-token-frames'
import { absolutePath } from '@src/shared/brands'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { recordingEvents } from '@tests/fakes/event-sink'

const U = absolutePath(resolve('/u'))

/** Wie der Zusammenbau: ob die Tokens gelesen sind. */
const loadedOf = async (clients: ReturnType<typeof createClientTokens>) => !('reason' in (await clients.load()))

/** Eine Verwaltung mit einem Token aus einem früheren Lauf, noch ohne Stufe; `ask` ruft damit eine Operation. */
async function setup() {
  let preGranted: PreGrantedAccess = {}
  const events = recordingEvents()
  const register = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose() {} }),
    events,
    platform: pathPlatformFor(process.platform),
    preGranted: () => preGranted
  })
  const file = memoryClientTokenFile()
  const clients = createClientTokens({ file, endAllOf: (holder) => register.endAllOf(holder), now: () => 5_000 })
  const desk = createTokenDesk({
    ...{ clients, register, loaded: loadedOf(clients), serverOn: () => true },
    folderOf: async (path) => (path === U ? U : undefined)
  })
  await desk({ list: {} })
  const made = await clients.create('Skript', U)
  if ('reason' in made) throw new Error(made.reason)
  const client = made.entry.clientId
  const holder: AccessHolder = { kind: 'client', clientId: client }
  const caller = { kind: 'external', client, connection: 'cli', environment: U } as const
  return {
    ...{ desk, register, clients, file, events, client, holder },
    ask: (required: 'view' | 'see' | 'control') =>
      register.check({ caller, required, environment: U, pageIncluded: true }),
    store: (level: 'off' | 'see' | 'control') => void (preGranted = { [U]: { [`client:${client}`]: level } })
  }
}

type Setup = Awaited<ReturnType<typeof setup>>

const answered = (row: Partial<TokenRow>) => ({ ok: true, value: expect.objectContaining({ ...row, server: 'on' }) })

describe('Verwaltung der Client-Tokens (agenten-zugriff/35)', () => {
  it('create: „Sehen“ bis zum Ende des Kerns, mit und ohne Angabe', async () => {
    const { desk, register } = await setup()
    expect(await desk({ create: { name: 'A', folder: U } })).toEqual(answered({ name: 'A', folder: U, level: 'see' }))
    expect(await desk({ create: { name: 'B', folder: U, level: 'see' } })).toEqual(answered({ level: 'see' }))
    expect(register.overview(U).grants).toMatchObject([
      { level: 'see', until: 'app' },
      { level: 'see', until: 'app' }
    ])
  })

  it('„Steuern“ lehnt der Kern selbst ab und legt nichts an', async () => {
    const { desk, register, clients, client } = await setup()
    const refused = { reason: 'level-too-high' }
    expect(await desk({ create: { name: 'A', folder: U, level: 'control' } })).toEqual(refused)
    expect(await desk({ grant: { client, level: 'control' } })).toEqual(refused)
    expect(clients.list()).toHaveLength(1)
    expect(register.current()).toEqual([])
  })

  it('ein relativer oder fehlender Ordner: folder-not-found', async () => {
    const { desk, clients } = await setup()
    for (const folder of ['u', resolve('/fehlt')])
      expect(await desk({ create: { name: 'A', folder } })).toEqual({ reason: 'folder-not-found' })
    expect(clients.list()).toHaveLength(1)
  })

  it('ist der Fragende vor der Antwort fort, bleibt kein Token, das niemand sah', async () => {
    const { desk, clients, register } = await setup()
    expect(await desk({ create: { name: 'A', folder: U } }, AbortSignal.abort())).toEqual({ reason: 'write-failed' })
    expect(clients.list()).toHaveLength(1)
    expect(register.current()).toEqual([])
  })

  it.each(['view', 'see'] as const)('grant erfüllt eine offene Anfrage „%s“ (E270)', async (level) => {
    const { desk, register, ask, client, holder } = await setup()
    ask(level)
    expect(await desk({ grant: { client } })).toEqual(answered({ level: 'see' }))
    expect(register.current()).toEqual([{ state: 'granted', holder, environment: U, level: 'see', until: 'app' }])
    expect(ask('see')).toEqual({ ok: true, level: 'see' })
  })

  it('grant verlängert dieselbe Stufe mit Frist und gilt auch nach „Ablehnen“ und „Beenden“', async () => {
    const { desk, register, ask, client, holder } = await setup()
    const granted = answered({ level: 'see' })
    register.grant(holder, U, 'see', '15m')
    expect(await desk({ grant: { client } })).toEqual(granted)
    expect(register.overview(U).grants).toMatchObject([{ until: 'app' }])
    register.revoke(holder, U)
    expect(await desk({ grant: { client } })).toEqual(granted)
    register.revoke(holder, U)
    ask('see')
    register.decline(holder, U)
    expect(await desk({ grant: { client } })).toEqual(granted)
  })

  it.each<[string, string, (at: Setup) => void]>([
    ['eine Anfrage „Steuern“', 'request-higher', ({ ask }) => void ask('control')],
    ['„Steuern“ läuft', 'access-higher', ({ register, holder }) => register.grant(holder, U, 'control', '1h')],
    ['„Steuern“ vorab erteilt', 'access-higher', ({ store }) => store('control')],
    ['der Zugriff steht auf „Aus“', 'access-off', ({ store }) => store('off')],
    [
      '„Aus“ mit offener Anfrage bis „Sehen“',
      'access-off',
      ({ store, ask }) => {
        store('off')
        ask('see')
      }
    ]
  ])('grant ändert nichts: %s (%s)', async (_case, reason, prepare) => {
    const at = await setup()
    prepare(at)
    const before = [at.register.current(), at.events.names().length]
    expect(await at.desk({ grant: { client: at.client } })).toEqual({ reason })
    expect([at.register.current(), at.events.names().length]).toEqual(before)
  })

  it('unbekannte Kennung: not-found; scheitert das Schreiben, sagt der Grund, was gilt', async () => {
    const { desk, file, clients, client } = await setup()
    file.failWrites = true
    expect(await desk({ create: { name: 'A', folder: U } })).toEqual({ reason: 'write-failed' })
    expect(await desk({ revoke: { client } })).toEqual({ reason: 'revoke-not-saved' })
    expect(clients.list()).toEqual([])
    expect(await desk({ grant: { client } })).toEqual({ reason: 'not-found' })
    expect(await desk({ revoke: { client: v.parse(clientIdSchema, 'fremd') } })).toEqual({ reason: 'not-found' })
  })

  it('nach revoke-not-saved speichert ein zweiter Widerruf, sobald das Schreiben wieder geht (M2-12)', async () => {
    const { desk, file, client } = await setup()
    file.failWrites = true
    for (const _try of [1, 2]) expect(await desk({ revoke: { client } })).toEqual({ reason: 'revoke-not-saved' })
    expect(file.written()).toContain(client)
    file.failWrites = false
    expect(await desk({ revoke: { client } })).toEqual(answered({ client, level: 'off' }))
    expect(file.written()).not.toContain(client)
    expect(await desk({ revoke: { client } })).toEqual({ reason: 'not-found' })
  })

  it('wartet auf das Lesen der Tokens; ist die Datei nicht lesbar, sagen es alle vier Befehle (M2-10)', async () => {
    const file = memoryClientTokenFile()
    file.unreadable = true
    const clients = createClientTokens({ file, endAllOf: () => {}, now: () => 0 })
    const { register, client } = await setup()
    const parts = { clients, register, folderOf: async () => U, serverOn: () => false }
    const early = createTokenDesk({ ...parts, loaded: loadedOf(clients) })
    const commands = [{ create: { name: 'A', folder: U } }, { list: {} }, { revoke: { client } }, { grant: { client } }]
    for (const command of commands) expect(await early(command)).toEqual({ reason: 'not-loaded' })
    file.unreadable = false
    const loaded = createTokenDesk({ ...parts, loaded: loadedOf(clients) })
    expect(await loaded({ create: { name: 'A', folder: U } })).toMatchObject({ value: { server: 'off' } })
  })
})
