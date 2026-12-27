/**
 * Der Umzug von Klartext in den Schlüsselbund (app-rahmen/123, A28, E134) an einem Profil alter Form. Der neue Ort ist hier
 * ein Beispiel; die echten drei Stellen bringen app-rahmen/133 und 138.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { sealedSecretStore } from '@src/main/adapters/app-data/secret-store'
import { electronWorkflowCipher } from '@src/main/adapters/electron/workflow-cipher'
import { APP_FILES } from '@src/main/ports/app-data'
import type { SecretStore } from '@src/main/ports/secret-store'
import { contentOf } from '@src/main/ports/stored-content'
import { moveToSecretStore, type PlaintextSecrets } from '@src/main/settings/secret-move'
import type { SecretRef } from '@src/shared/setting-definitions/secret'
import { memorySecretStore } from '@tests/fakes/secret-store'
import { profileFolder } from '@tests/support/profile-folder'
import { scriptedSafeStorage } from '@tests/support/safe-storage'

const FIXTURE = join(import.meta.dirname, '../../../../fixtures/app-settings/plaintext-secrets-2026-12.json')
const plaintext = readFileSync(FIXTURE, 'utf8')
const VALUES = { 'wetter.API_KEY': 'ganz-geheimer-wert-4711', 'wetter.REGION': 'eu' }

const log = { error: vi.fn() }
beforeEach(() => log.error.mockClear())

interface OldServer {
  name: string
  env: Record<string, string>
}

/** Das alte Profil und ein neuer Ort im selben Profil. `broken` lässt einen der beiden Schreibschritte scheitern. */
function setUp() {
  const profile = profileFolder({ 'settings.json': plaintext })
  const data = createAppData(profile.file)
  const broken = { adopt: false, clear: false }
  const servers = () => (contentOf(data.read(APP_FILES.settings))?.['ollamaMcpServers'] ?? []) as OldServer[]
  const refs = () =>
    contentOf(data.read(APP_FILES.settingValues))?.['core.env'] as Record<string, SecretRef> | undefined
  const written = (isBroken: boolean, write: () => { ok: boolean }) =>
    isBroken || !write().ok ? { reason: 'io' } : undefined
  const place = (): PlaintextSecrets => ({
    values: Object.fromEntries(
      servers().flatMap(({ name, env }) =>
        Object.entries(env).map(([variable, value]) => [`${name}.${variable}`, value])
      )
    ),
    adopted: refs,
    adopt: (next) => written(broken.adopt, () => data.setKey(APP_FILES.settingValues, 'core.env', next)),
    clear: () =>
      written(broken.clear, () => {
        const cleared = servers().map((server) => ({ ...server, env: {} }))
        return data.setKey(APP_FILES.settings, 'ollamaMcpServers', cleared)
      })
  })
  /** Setzt am alten Ort eine Variable, wie von Hand oder durch eine ältere Fassung der App. */
  const writeOld = (variable: string, value: string) => {
    const next = servers().map((server) =>
      server.name === 'wetter' ? { ...server, env: { ...server.env, [variable]: value } } : server
    )
    data.setKey(APP_FILES.settings, 'ollamaMcpServers', next)
  }
  return { profile, data, broken, refs, place, writeOld }
}

const valuesIn = async (store: SecretStore, refs: Record<string, SecretRef> = {}) =>
  Object.fromEntries(await Promise.all(Object.entries(refs).map(async ([name, ref]) => [name, await store.read(ref)])))

const all = Object.fromEntries(Object.entries(VALUES).map(([name, value]) => [name, { value }]))

describe('Ein Umzug, der gelingt', () => {
  it('bringt jeden Wert unverändert in den Schlüsselbund und lässt im ganzen Profil keinen Klartext', async () => {
    const { profile, data, refs, place } = setUp()
    const store = sealedSecretStore(data, electronWorkflowCipher(scriptedSafeStorage(), 'darwin'))
    expect(await moveToSecretStore(store, place(), log)).toEqual({ moved: true })
    expect(await valuesIn(store, refs())).toEqual(all)
    expect(profile.allText()).not.toContain(VALUES['wetter.API_KEY'])
    expect(contentOf(data.read(APP_FILES.settings))?.['autoSave']).toBe(true)
  })

  it('ändert beim zweiten Lauf nichts', async () => {
    const { profile, place } = setUp()
    const store = memorySecretStore()
    await moveToSecretStore(store, place(), log)
    const before = profile.allText()
    expect(await moveToSecretStore(store, place(), log)).toEqual({ moved: true })
    expect(profile.allText()).toBe(before)
    expect(store.values()).toHaveLength(2)
  })
})

describe('Ein Umzug, der scheitert, lässt den alten Wert liegen', () => {
  it.each([
    ['unavailable', 0],
    ['failed', 0],
    ['failed', 1]
  ] as const)('Schlüsselbund %s nach %i Werten', async (reason, after) => {
    const { profile, refs, place } = setUp()
    const store = memorySecretStore()
    store.break(reason, after)
    expect(await moveToSecretStore(store, place(), log)).toEqual({ reason })
    expect(profile.text('settings.json')).toBe(plaintext)
    expect(refs()).toBeUndefined()
    expect(store.values()).toEqual([])
  })

  it('der Schlüsselbund gibt einen anderen Wert zurück, als er bekam', async () => {
    const { profile, refs, place } = setUp()
    const store = memorySecretStore()
    const lying: SecretStore = { ...store, read: async () => ({ value: 'falsch' }) }
    expect(await moveToSecretStore(lying, place(), log)).toEqual({ reason: 'failed' })
    expect(profile.text('settings.json')).toBe(plaintext)
    expect(refs()).toBeUndefined()
    expect(store.values()).toEqual([])
  })

  it('der neue Ort lässt sich nicht schreiben; danach gelingt ein neuer Lauf', async () => {
    const { profile, broken, refs, place } = setUp()
    const store = memorySecretStore()
    broken.adopt = true
    expect(await moveToSecretStore(store, place(), log)).toEqual({ reason: 'failed' })
    expect(profile.text('settings.json')).toBe(plaintext)
    expect(store.values()).toEqual([])
    broken.adopt = false
    expect(await moveToSecretStore(store, place(), log)).toEqual({ moved: true })
    expect(await valuesIn(store, refs())).toEqual(all)
  })
})

it('kommt ein Teil der Verweise nicht an, verschwinden nur deren Werte wieder, und kein Klartext', async () => {
  const { profile, refs, place } = setUp()
  const store = memorySecretStore()
  const partly: PlaintextSecrets = {
    ...place(),
    async adopt({ 'wetter.REGION': region, ...rest }) {
      expect(region).toBeDefined()
      await place().adopt(rest)
      return { left: ['wetter.REGION'] }
    }
  }
  expect(await moveToSecretStore(store, partly, log)).toEqual({ reason: 'plaintext-left' })
  expect(await valuesIn(store, refs())).toEqual({ 'wetter.API_KEY': { value: VALUES['wetter.API_KEY'] } })
  expect(store.values()).toEqual([VALUES['wetter.API_KEY']])
  expect(profile.text('settings.json')).toBe(plaintext)
})

describe('Bleibt der Klartext nach dem Umzug stehen', () => {
  it('sagt es `plaintext-left`, und der nächste Lauf entfernt ihn, ohne neue Verweise', async () => {
    const { profile, broken, refs, place } = setUp()
    const store = memorySecretStore()
    broken.clear = true
    expect(await moveToSecretStore(store, place(), log)).toEqual({ reason: 'plaintext-left' })
    const adopted = refs()
    broken.clear = false
    expect(await moveToSecretStore(store, place(), log)).toEqual({ moved: true })
    expect(refs()).toEqual(adopted)
    expect(store.values()).toHaveLength(2)
    expect(profile.allText()).not.toContain(VALUES['wetter.API_KEY'])
  })

  it.each(['unavailable', 'missing'] as const)('und behält ihn, solange ein Verweis `%s` ist', async (reason) => {
    const { profile, broken, place } = setUp()
    const store = memorySecretStore()
    broken.clear = true
    await moveToSecretStore(store, place(), log)
    broken.clear = false
    const locked: SecretStore = { ...store, read: async () => ({ reason }) }
    const expected = reason === 'missing' ? 'failed' : reason
    expect(await moveToSecretStore(locked, place(), log)).toEqual({ reason: expected })
    expect(profile.text('settings.json')).toBe(plaintext)
  })
})

describe('Kommt nach einem Lauf wieder Klartext an den alten Ort', () => {
  /** Beim ersten Lauf bleibt der Klartext stehen; danach geht wieder alles. */
  async function afterFirstRun() {
    const world = setUp()
    const store = memorySecretStore()
    world.broken.clear = true
    await moveToSecretStore(store, world.place(), log)
    world.broken.clear = false
    return { ...world, store, first: world.refs() }
  }

  it('zieht ein neuer Wert mit um, bevor der Klartext verschwindet; die alten Verweise bleiben', async () => {
    const { profile, refs, place, writeOld, store, first } = await afterFirstRun()
    writeOld('SPAETER', 'spaeter-geheim-0815')
    expect(await moveToSecretStore(store, place(), log)).toEqual({ moved: true })
    expect(await valuesIn(store, refs())).toEqual({ ...all, 'wetter.SPAETER': { value: 'spaeter-geheim-0815' } })
    expect(refs()).toMatchObject(first ?? {})
    expect(profile.allText()).not.toContain('spaeter-geheim-0815')
  })

  it.each(['Schlüsselbund', 'neuer Ort'])('bleibt alles liegen, wenn dabei scheitert: %s', async (part) => {
    const { profile, broken, refs, place, writeOld, store, first } = await afterFirstRun()
    writeOld('SPAETER', 'spaeter-geheim-0815')
    const before = profile.text('settings.json')
    broken.adopt = part === 'neuer Ort'
    const failing: SecretStore = { ...store, put: async () => ({ reason: 'failed' }) }
    expect(await moveToSecretStore(broken.adopt ? store : failing, place(), log)).toEqual({ reason: 'failed' })
    expect(profile.text('settings.json')).toBe(before)
    expect(refs()).toEqual(first)
    expect(store.values()).toHaveLength(2)
  })

  it('bleibt ein abweichender Wert liegen, und der abgelegte gilt weiter', async () => {
    const { profile, refs, place, writeOld, store } = await afterFirstRun()
    writeOld('API_KEY', 'anderer-geheimer-wert')
    const before = profile.text('settings.json')
    expect(await moveToSecretStore(store, place(), log)).toEqual({ reason: 'plaintext-left' })
    expect(profile.text('settings.json')).toBe(before)
    expect(await valuesIn(store, refs())).toEqual(all)
  })
})

it('Bleibt nach einem gescheiterten Umzug ein Wert im Schlüsselbund, steht es ohne ihn im Protokoll', async () => {
  const { broken, place } = setUp()
  broken.adopt = true
  const store: SecretStore = { ...memorySecretStore(), remove: () => ({ reason: 'failed' }) }
  expect(await moveToSecretStore(store, place(), log)).toEqual({ reason: 'failed' })
  expect(log.error.mock.calls).toEqual([['secrets.remove', 'failed']])
})
