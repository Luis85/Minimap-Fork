/** Die Art `secret` in der Schicht (app-rahmen/123): gesetzt oder nicht, nie der Wert, nie Klartext. */
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import { createAppData } from '@src/main/adapters/app-data'
import { sealedSecretStore } from '@src/main/adapters/app-data/secret-store'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { electronWorkflowCipher } from '@src/main/adapters/electron/workflow-cipher'
import { fileEventJournal } from '@src/main/adapters/event-journal'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import type { SecretStore } from '@src/main/ports/secret-store'
import type { SettingValues } from '@src/main/ports/setting-values'
import { createSettingsLayer } from '@src/main/settings/layer'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memorySecretStore } from '@tests/fakes/secret-store'
import { appPlace, localPlace, memorySettingValues } from '@tests/fakes/setting-values'
import { exampleSettings } from '@tests/support/example-settings'
import { profileFolder } from '@tests/support/profile-folder'
import { scriptedSafeStorage } from '@tests/support/safe-storage'

const key = 'core.exampleSecret'
const localKey = 'core.exampleLocalSecret'
const folder = absolutePath('/projekt')
const owner = { caller: { kind: 'owner' } } as const
const VALUE = 'ganz-geheimer-wert-4711'
const SECOND = 'zweiter-geheimer-wert-0815'

function setUp({
  store = memorySettingValues(),
  secrets = memorySecretStore(),
  outlets = []
}: {
  store?: SettingValues
  secrets?: SecretStore
  outlets?: { deliver(event: CoreEvent): void }[]
} = {}) {
  const local = localEvents(vi.fn())
  const events: CoreEvent[] = []
  const record = { deliver: (event: CoreEvent) => void events.push(event) }
  const sink = createEventSink({ boot: 'test', now: () => 0, outlets: [record, local, ...outlets] })
  const log = { error: vi.fn(), info: vi.fn() }
  const parts = { definitions: exampleSettings, store, log, secrets }
  return { events, log, layer: createSettingsLayer({ ...parts, events: { publish: sink.publish, on: local.on } }) }
}

const refIn = (store: SettingValues) => {
  const stored = store.read(appPlace)
  return 'values' in stored ? stored.values[key] : stored
}

describe('Ein Geheimnis setzen und lesen', () => {
  it('legt den Wert in den Schlüsselbund und nur den Verweis in die Datei; Antworten nennen nie den Wert', async () => {
    const [store, secrets] = [memorySettingValues(), memorySecretStore()]
    const { layer, events } = setUp({ store, secrets })
    expect(await layer.get(key)).toEqual({ secret: 'unset' })
    expect(await layer.openSecret(key)).toEqual({ reason: 'unset' })
    expect(await layer.set(key, VALUE, owner)).toEqual({ secret: 'set' })
    expect(await layer.get(key)).toEqual({ secret: 'set' })
    expect(secrets.values()).toEqual([VALUE])
    expect(refIn(store)).toEqual({ secret: expect.stringMatching(/^[\da-f-]{36}$/) })
    expect(await layer.openSecret(key)).toEqual({ value: VALUE })
    expect(events.map(({ payload }) => payload)).toEqual([{ key }])
  })

  it('ersetzt und entfernt ohne Rest, je eine Meldung', async () => {
    const [store, secrets] = [memorySettingValues(), memorySecretStore()]
    const { layer, events } = setUp({ store, secrets })
    await layer.set(key, VALUE, owner)
    await layer.set(key, SECOND, owner)
    expect(secrets.values()).toEqual([SECOND])
    expect(await layer.set(key, null, owner)).toEqual({ secret: 'unset' })
    expect(await layer.get(key)).toEqual({ secret: 'unset' })
    expect(secrets.values()).toEqual([])
    expect(events).toHaveLength(3)
    expect(await layer.set(key, null, owner)).toEqual({ secret: 'unset' })
    expect(events).toHaveLength(3)
  })

  it('zwei Schreiber zugleich lassen genau einen Wert zurück', async () => {
    const secrets = memorySecretStore()
    const { layer } = setUp({ secrets })
    await Promise.all([layer.set(key, VALUE, owner), layer.set(key, SECOND, owner)])
    expect(secrets.values()).toHaveLength(1)
    expect(await layer.openSecret(key)).toEqual({ value: secrets.values()[0] })
  })

  it('meldet, wenn ein anderer das Geheimnis geändert hat, und liest nie den alten Verweis', async () => {
    const [store, secrets] = [memorySettingValues(), memorySecretStore()]
    const [first, second] = [setUp({ store, secrets }), setUp({ store, secrets })]
    await first.layer.set(key, VALUE, owner)
    await first.layer.get(key)
    await second.layer.set(key, SECOND, owner)
    expect(await first.layer.get(key)).toEqual({ secret: 'set' })
    expect(await first.layer.openSecret(key)).toEqual({ value: SECOND })
    expect(first.events).toHaveLength(2)
  })

  it('liegt je Ordner im Profil, nie im Projektordner', async () => {
    const store = memorySettingValues()
    const { layer } = setUp({ store })
    expect(await layer.set(localKey, VALUE, { ...owner, folder })).toEqual({ secret: 'set' })
    expect(await layer.get(localKey, folder)).toEqual({ secret: 'set' })
    expect(await layer.get(localKey, absolutePath('/anderes'))).toEqual({ secret: 'unset' })
    expect(await layer.get(localKey)).toEqual({ reason: 'folder-required' })
    expect(await layer.openSecret(localKey, folder)).toEqual({ value: VALUE })
    expect(store.read(localPlace(folder))).toEqual({ values: { [localKey]: { secret: expect.any(String) } } })
    expect(await store.readProject({ folder, owner: 'core' })).toEqual({ values: {} })
  })

  it.each(['external', 'minimap-agent', 'plugin', 'core'] as const)('nimmt von %s keines an', async (kind) => {
    const secrets = memorySecretStore()
    const { layer } = setUp({ secrets })
    expect(await layer.set(key, VALUE, { caller: { kind } })).toEqual({ reason: 'not-allowed' })
    expect(secrets.values()).toEqual([])
  })

  it('hat ohne Warten keinen Wert: `current` kennt kein Geheimnis', () => {
    type Layer = ReturnType<typeof setUp>['layer']
    type Current = Parameters<Layer['current']>[0]
    expectTypeOf<Extract<Current, typeof key | typeof localKey>>().toEqualTypeOf<never>()
    expectTypeOf<Parameters<Layer['openSecret']>[0]>().toEqualTypeOf<typeof key | typeof localKey>()
    expect(true).toBe(true)
  })
})

describe('Wenn etwas scheitert', () => {
  it.each(['unavailable', 'failed'] as const)('nennt Setzen `%s`; der alte Wert gilt weiter', async (reason) => {
    const [store, secrets] = [memorySettingValues(), memorySecretStore()]
    const { layer, events } = setUp({ store, secrets })
    await layer.set(key, VALUE, owner)
    const before = refIn(store)
    secrets.break(reason)
    expect(await layer.set(key, SECOND, owner)).toEqual({ reason })
    expect(await layer.openSecret(key)).toEqual({ reason })
    expect(await layer.get(key)).toEqual({ secret: 'set' })
    expect(refIn(store)).toEqual(before)
    expect(events).toHaveLength(1)
    // Entfernen geht auch dann.
    expect(await layer.set(key, null, owner)).toEqual({ secret: 'unset' })
  })

  it('ohne übergebenen Schlüsselbund ist er nicht verfügbar', async () => {
    const store = memorySettingValues()
    const { publish, on } = { publish: vi.fn(), on: vi.fn() }
    const log = { error: vi.fn(), info: vi.fn() }
    const layer = createSettingsLayer({ definitions: exampleSettings, store, events: { publish, on }, log })
    expect(await layer.set(key, VALUE, owner)).toEqual({ reason: 'unavailable' })
    expect(store.read(appPlace)).toEqual({ values: {} })
  })

  it('lässt nichts im Schlüsselbund, wenn die Datei sich nicht schreiben lässt', async () => {
    const [store, secrets] = [memorySettingValues(), memorySecretStore()]
    const { layer, log } = setUp({ store, secrets })
    await layer.set(key, VALUE, owner)
    store.failWrites('io')
    expect(await layer.set(key, SECOND, owner)).toEqual({ reason: 'failed' })
    expect(secrets.values()).toEqual([VALUE])
    expect(await layer.openSecret(key)).toEqual({ value: VALUE })
    expect(log.error).toHaveBeenCalled()
    expect(JSON.stringify([log.info.mock.calls, log.error.mock.calls])).not.toContain(SECOND)
  })

  it.each([
    ['Klartext', VALUE],
    ['ein Verweis ins Leere', { secret: crypto.randomUUID() }],
    ['ein Verweis mit Klartext daneben', { secret: crypto.randomUUID(), value: VALUE }]
  ])('gilt %s in der Datei als nicht gesetzt und geht nie heraus', async (_name, stored) => {
    const { layer, log } = setUp({ store: memorySettingValues({ [key]: stored }) })
    expect(await layer.get(key)).toEqual({ secret: 'unset', invalid: true })
    expect(await layer.openSecret(key)).toEqual({ reason: 'unset' })
    expect(JSON.stringify([log.info.mock.calls, log.error.mock.calls])).not.toContain(VALUE)
  })
})

describe('Wenn die Datei der Einstellungen sich nicht lesen lässt', () => {
  it.each(['io', 'corrupt', 'unsupported-version'] as const)(
    'ist das Öffnen bei `%s` gescheitert, nicht „nicht gesetzt“, mit und ohne gemerkten Stand',
    async (reason) => {
      const [store, secrets] = [memorySettingValues(), memorySecretStore()]
      const known = setUp({ store, secrets })
      await known.layer.set(key, VALUE, owner)
      await known.layer.get(key)
      store.breakPlace(appPlace, reason)
      expect(await setUp({ store, secrets }).layer.openSecret(key)).toEqual({ reason: 'failed' })
      expect(await known.layer.openSecret(key)).toEqual({ reason: 'failed' })
    }
  )

  it('meldet `get` keinen alten Stand als gesetzt, und wer ihn sah, erfährt davon', async () => {
    const store = memorySettingValues()
    const { layer, events } = setUp({ store })
    await layer.set(key, VALUE, owner)
    await layer.get(key)
    store.breakPlace(appPlace, 'io')
    expect(await layer.get(key)).toEqual({ secret: 'unset', invalid: true })
    expect(events).toHaveLength(2)
  })

  it.each([SECOND, null])('schreibt Setzen nichts: Der alte Verweis ginge verloren (%s)', async (value) => {
    const [files, secrets] = [memorySettingValues(), memorySecretStore()]
    await setUp({ store: files, secrets }).layer.set(key, VALUE, owner)
    // Nur das Lesen ist gestört; bis zum Schreiben hat das andere Programm die Datei wieder losgelassen.
    const { layer } = setUp({ store: { ...files, read: () => ({ reason: 'io' }) }, secrets })
    const before = refIn(files)
    expect(await layer.set(key, value, owner)).toEqual({ reason: 'failed' })
    expect(refIn(files)).toEqual(before)
    expect(secrets.values()).toEqual([VALUE])
  })
})

describe('Lässt sich der alte Wert nicht aus dem Schlüsselbund entfernen', () => {
  it.each([SECOND, null])('steht es im Protokoll, und das nächste Setzen holt es nach (%s)', async (value) => {
    const secrets = memorySecretStore()
    let isLocked = false
    const locking: SecretStore = {
      ...secrets,
      remove: (ref) => (isLocked ? { reason: 'failed' } : secrets.remove(ref))
    }
    const { layer, log } = setUp({ secrets: locking })
    await layer.set(key, VALUE, owner)
    isLocked = true
    expect(await layer.set(key, value, owner)).toEqual({ secret: value ? 'set' : 'unset' })
    expect(log.error.mock.calls).toEqual([['secrets.remove', 'failed']])
    expect(secrets.values()).toContain(VALUE)
    isLocked = false
    await layer.set(key, null, owner)
    expect(secrets.values()).toEqual([])
  })
})

describe('Der Wert in Dateien, Protokoll, Journal und Ereignissen', () => {
  function onDisk(backend?: 'basic_text') {
    const profile = profileFolder()
    const lines: unknown[] = []
    const line = (...parts: unknown[]) => void lines.push(parts.map(String), JSON.stringify(parts))
    const log = { error: line, warn: line, info: line, debug: line }
    const data = createAppData(profile.file, log)
    const project = memoryFiles({})
    const cipher = electronWorkflowCipher(scriptedSafeStorage(backend), 'linux')
    const world = setUp({
      store: jsonSettingValues(data, project, 'posix'),
      secrets: sealedSecretStore(data, cipher),
      outlets: [fileEventJournal({ folder: profile.file('events'), log: line })]
    })
    const heard: unknown[] = []
    world.layer.watch((change) => void heard.push(change))
    const written = () => profile.allText() + JSON.stringify([...project.contents().values()].map(String))
    const said = () =>
      JSON.stringify([lines, world.log.error.mock.calls, world.log.info.mock.calls, heard, world.events])
    return { ...world, profile, written, said }
  }

  it('steht nirgends, weder beim Setzen noch beim Scheitern', async () => {
    const { layer, profile, written, said } = onDisk()
    await layer.set(key, VALUE, owner)
    await layer.set(localKey, SECOND, { ...owner, folder })
    await layer.get(key)
    await layer.openSecret(key)
    await layer.set(key, 'x'.repeat(9_000) + VALUE, owner)
    await layer.set(key, VALUE, { caller: { kind: 'external' } })
    // Die Suche sieht, was sie sehen soll: das Journal nennt den Schlüssel.
    expect(written()).toContain(`"key":"${localKey}"`)
    expect(said()).toContain(key)
    for (const place of [written(), said()]) {
      expect(place).not.toContain(VALUE)
      expect(place).not.toContain(SECOND)
    }
    expect(profile.text('setting-values.json')).toContain('"secret"')
  })

  it('entsteht unter Linux ohne Anzeige auch nicht als Rückfall in einer Datei', async () => {
    const { layer, written, said } = onDisk('basic_text')
    expect(await layer.set(key, VALUE, owner)).toEqual({ reason: 'unavailable' })
    expect(await layer.get(key)).toEqual({ secret: 'unset' })
    expect(written()).toBe('[]')
    expect(said()).not.toContain(VALUE)
  })
})
