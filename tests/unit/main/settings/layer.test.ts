import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import type { SettingDefinitions } from '@src/shared/setting-definitions/definition'
import { APP_FILES } from '@src/main/ports/app-data'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import { createSettingsLayer } from '@src/main/settings/layer'
import { exampleSettings } from '@tests/support/example-settings'
import { expectEvent, expectNoEvent, recordingEvents, type RecordingEvents } from '@tests/fakes/event-sink'
import { appPlace, localPlace, memorySettingValues } from '@tests/fakes/setting-values'

const folder = absolutePath('/projekt')
const other = absolutePath('/anderes')
const owner = { caller: { kind: 'owner' } } as const
const core = { caller: { kind: 'core' } } as const

/** Der echte Sink mit den Abonnenten im Hauptprozess; `events` sammelt, was er hinausgibt. */
function eventPath() {
  const events: RecordingEvents = recordingEvents()
  const local = localEvents(vi.fn())
  const record = { deliver: (event: CoreEvent) => void events.events.push(event) }
  const sink = createEventSink({ boot: 'test', now: () => 0, outlets: [record, local] })
  return { events, path: { publish: sink.publish, on: local.on } }
}

function setUp(store = memorySettingValues()) {
  const { events, path } = eventPath()
  const log = { error: vi.fn(), info: vi.fn() }
  return { store, events, log, layer: createSettingsLayer({ definitions: exampleSettings, store, events: path, log }) }
}

describe('Setzen', () => {
  it('antwortet mit dem Wert, und er gilt', async () => {
    const { layer } = setUp()
    expect(await layer.set('core.exampleToggle', false, core)).toEqual({ value: false })
    expect(await layer.get('core.exampleToggle')).toEqual({ value: false, source: 'stored' })
    // Was die Definition nicht kennt, kommt nicht in die Datei.
    const value = { enabled: false, days: 7 }
    expect(await layer.set('core.exampleGroup', { ...value, fremd: 1 }, core)).toEqual({ value })
  })

  it('gilt im Profil schon, wenn der Aufruf zurückkehrt', () => {
    const { layer } = setUp()
    void layer.set('core.exampleChoice', 'quit', core)
    const now = layer.current('core.exampleChoice')
    expectTypeOf(now).toEqualTypeOf<'tray' | 'quit'>()
    expect(now).toBe('quit')
  })

  it('nennt `unknown-key` ohne Definition', async () => {
    const { layer } = setUp()
    expect(await layer.set('core.gibtEsNicht', 1, owner)).toEqual({ reason: 'unknown-key' })
    expect(await layer.set('toString', 1, owner)).toEqual({ reason: 'unknown-key' })
    expect(await layer.get('core.gibtEsNicht')).toEqual({ reason: 'unknown-key' })
  })

  it('nennt `invalid` für einen Wert außerhalb der Definition und je Ordner ohne Ordner', async () => {
    const { layer, store } = setUp()
    expect(await layer.set('core.exampleNumber', 80, owner)).toEqual({ reason: 'invalid' })
    expect(await layer.set('core.exampleLocal', 'x', owner)).toEqual({ reason: 'invalid' })
    expect(await layer.get('core.exampleLocal')).toEqual({ reason: 'folder-required' })
    expect(store.read(appPlace)).toEqual({ values: {} })
  })

  it.each(['external', 'minimap-agent', 'plugin', 'core'] as const)(
    'nennt `not-allowed`, wenn %s eine Einstellung mit Rechten setzt',
    async (kind) => {
      const { layer, store } = setUp()
      expect(await layer.set('core.exampleServer', false, { caller: { kind } })).toEqual({ reason: 'not-allowed' })
      expect(store.read(appPlace)).toEqual({ values: {} })
      expect(await layer.set('core.exampleServer', false, owner)).toEqual({ value: false })
    }
  )

  it.each([
    ['core.exampleToggle', false],
    ['core.exampleLocal', 'x'],
    ['core.exampleFolder', 'doku']
  ] as const)(
    'nennt `failed`, wenn die Datei von %s sich nicht schreiben lässt; der alte Wert gilt',
    async (key, value) => {
      const { layer, store, events, log } = setUp()
      const before = await layer.get(key, folder)
      store.failWrites('io')
      expect(await layer.set(key, value, { ...core, folder })).toEqual({ reason: 'failed' })
      expect(await layer.get(key, folder)).toEqual(before)
      expectNoEvent(events, 'setting.changed')
      expect(log.error).toHaveBeenCalledWith('setting-values.write', 'io')
    }
  )

  it('schreibt nichts in eine Datei neuerer Fassung', async () => {
    const { layer, store } = setUp()
    store.breakPlace(appPlace, 'unsupported-version')
    expect(await layer.set('core.exampleToggle', false, owner)).toEqual({ reason: 'failed' })
    expect(store.read(appPlace)).toEqual({ reason: 'unsupported-version' })
  })

  it('legt ein Geheimnis ohne Schlüsselbund nie in eine Datei und gibt es nie heraus (mehr in `secrets.test.ts`)', async () => {
    const { layer, store } = setUp(memorySettingValues({ 'core.exampleSecret': 'klartext' }))
    expect(await layer.set('core.exampleSecret', 'geheim', owner)).toEqual({ reason: 'unavailable' })
    expect(store.read(appPlace)).toEqual({ values: { 'core.exampleSecret': 'klartext' } })
    expect(await layer.get('core.exampleSecret')).toEqual({ secret: 'unset', invalid: true })
  })
})

describe('Ein zweiter Schreiber derselben Datei', () => {
  it.each(['core.exampleServer', 'core.exampleToggle'] as const)(
    'schreibt %s auch dann, wenn nur der gemerkte Stand schon so lautet',
    async (key) => {
      const { layer, store } = setUp()
      const second = setUp(store).layer
      await layer.set(key, false, owner)
      expect(layer.current(key)).toBe(false)
      await second.set(key, true, owner)
      expect(await layer.set(key, false, owner)).toEqual({ value: false })
      expect(store.read(appPlace)).toEqual({ values: { [key]: false } })
    }
  )

  it('meldet einen Wert, den der andere schon schrieb und der hier noch nicht galt', async () => {
    const { layer, store, events } = setUp()
    expect(layer.current('core.exampleServer')).toBe(true)
    await setUp(store).layer.set('core.exampleServer', false, owner)
    expect(await layer.set('core.exampleServer', false, owner)).toEqual({ value: false })
    expect(layer.current('core.exampleServer')).toBe(false)
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })

  it.each([
    ['core.exampleServer', false],
    ['core.exampleAccess', {}]
  ] as const)(
    'seine Wahl gilt für %s mit Rechten beim nächsten Lesen, an beiden Türen, und wird einmal gemeldet',
    async (key, strict) => {
      const { layer, store, events } = setUp()
      const current = () => (key === 'core.exampleServer' ? layer.current(key) : layer.current(key, folder))
      expect(current()).not.toEqual(strict)
      await setUp(store).layer.set(key, strict, { ...owner, folder })
      expect(current()).toEqual(strict)
      expect(await layer.get(key, folder)).toEqual({ value: strict, source: 'stored' })
      current()
      expect(expectEvent(events, 'setting.changed').map(({ payload }) => payload.key)).toEqual([key])
    }
  )

  it.each([
    { set: 'core.exampleChoice', value: 'quit', others: ['core.exampleServer', 'core.exampleToggle'] },
    { set: 'core.exampleLocal', value: 'x', others: ['core.exampleAccess'] }
  ] as const)('beim Setzen von $set meldet die Schicht auch $others, je einmal', async ({ set, value, others }) => {
    const { layer, store, events } = setUp()
    const second = setUp(store).layer
    const strict = { 'core.exampleServer': false, 'core.exampleToggle': false, 'core.exampleAccess': {} }
    // Gelesen, aber vom anderen nicht geändert: Das meldet niemand.
    for (const key of [set, 'core.exampleSlider', ...others]) await layer.get(key, folder)
    for (const key of others) await second.set(key, strict[key], { ...owner, folder })
    // Wer das Ereignis hört, liest alles neu; das meldet nichts doppelt.
    layer.watch(() => void others.map((key) => layer.get(key, folder)))
    await layer.set(set, value, { ...owner, folder })
    for (const key of others) expect(await layer.get(key, folder)).toEqual({ value: strict[key], source: 'stored' })
    const keys = expectEvent(events, 'setting.changed').map(({ payload }) => payload.key)
    expect(keys.sort()).toEqual([set, ...others].sort())
  })

  it('das Lesen eines Werts mit Rechten holt und meldet auch die übrigen Werte der Datei', async () => {
    const { layer, store, events } = setUp()
    expect(layer.current('core.exampleToggle')).toBe(true)
    await setUp(store).layer.set('core.exampleToggle', false, owner)
    expect(layer.current('core.exampleToggle')).toBe(true)
    expectNoEvent(events, 'setting.changed')
    layer.current('core.exampleServer')
    expect(layer.current('core.exampleToggle')).toBe(false)
    expect(expectEvent(events, 'setting.changed').map(({ payload }) => payload)).toEqual([
      { key: 'core.exampleToggle' }
    ])
  })

  it('ist die Datei gerade nicht lesbar, gilt mit Rechten der strengste Wert, ohne Rechte der gemerkte', () => {
    const { layer, store, events, log } = setUp(memorySettingValues({ 'core.exampleToggle': false }))
    layer.current('core.exampleToggle')
    layer.current('core.exampleServer')
    store.breakPlace(appPlace, 'io')
    for (let reads = 0; reads < 3; reads += 1) expect(layer.current('core.exampleServer')).toBe(false)
    expect(layer.current('core.exampleToggle')).toBe(false)
    expect(expectEvent(events, 'setting.changed').map(({ payload }) => payload)).toEqual([
      { key: 'core.exampleServer' }
    ])
    expect(log.error.mock.calls).toEqual([['setting-values.read', 'io']])
  })

  /** Zwei gemerkte Werte ohne Rechte, die nicht ihre Vorgabe sind; danach ist die Datei nicht lesbar. */
  function setUpBusy() {
    const parts = setUp(memorySettingValues({ 'core.exampleToggle': false, 'core.exampleSlider': 20 }))
    const shown = () => [parts.layer.current('core.exampleToggle'), parts.layer.current('core.exampleSlider')]
    expect(shown()).toEqual([false, 20])
    parts.store.breakPlace(appPlace, 'io')
    return { ...parts, shown }
  }

  it.each([
    ['core.exampleChoice', 'quit'],
    ['core.exampleToggle', true],
    ['core.exampleToggle', false]
  ])('scheitert `set` von %s auf %s an einer nicht lesbaren Datei, gilt alles Gemerkte weiter', async (key, value) => {
    const { layer, store, events, shown } = setUpBusy()
    expect(await layer.set(key, value, core)).toEqual({ reason: 'failed' })
    expect(shown()).toEqual([false, 20])
    expectNoEvent(events, 'setting.changed')
    // Wieder lesbar, gilt beim nächsten Lesen die Datei, und was abweicht, wird gemeldet.
    store.breakPlace(appPlace, 'corrupt')
    expect(shown()).toEqual([true, 15])
    expect(expectEvent(events, 'setting.changed')).toHaveLength(2)
  })

  it('ist die Datei gleich nach dem Schreiben nicht lesbar, gilt der neue Wert, und die übrigen bleiben', async () => {
    const { layer, store, events, shown } = setUpBusy()
    vi.spyOn(store, 'write').mockReturnValue(undefined)
    expect(await layer.set('core.exampleToggle', true, core)).toEqual({ value: true })
    expect(shown()).toEqual([true, 20])
    expect(expectEvent(events, 'setting.changed').map(({ payload }) => payload)).toEqual([
      { key: 'core.exampleToggle' }
    ])
  })
})

describe('Lesen beschädigter Werte', () => {
  it('nimmt für einen ungültigen Wert die Vorgabe, mit Rechten den strengsten, und protokolliert nur den Schlüssel', async () => {
    const { layer, log } = setUp(
      memorySettingValues({
        'core.exampleToggle': 'kaputt',
        'core.exampleServer': 'kaputt',
        'core.exampleNumber': 5000
      })
    )
    expect(await layer.get('core.exampleToggle')).toEqual({ value: true, source: 'default', invalid: true })
    expect(await layer.get('core.exampleServer')).toEqual({ value: false, source: 'strictest', invalid: true })
    expect(layer.current('core.exampleNumber')).toBe(5000)
    expect(log.info.mock.calls).toEqual([
      ['setting-values.invalid', { keys: ['core.exampleToggle'] }],
      ['setting-values.invalid', { keys: ['core.exampleServer'] }]
    ])
  })

  it.each(['corrupt', 'io', 'unsupported-version'] as const)(
    'gilt bei einer unlesbaren Datei (%s) für jeden ihrer Werte',
    async (reason) => {
      const { layer, store } = setUp()
      store.breakPlace(appPlace, reason)
      store.breakPlace(localPlace(folder), reason)
      expect(layer.current('core.exampleToggle')).toBe(true)
      expect(layer.current('core.exampleNumber')).toBe(4100)
      expect(layer.current('core.exampleServer')).toBe(false)
      expect(layer.current('core.exampleLocal', folder)).toBe('none')
      expect(layer.current('core.exampleAccess', folder)).toEqual({})
      expect(layer.current('core.exampleAccess', other)).toEqual({ everyone: 'see' })
    }
  )

  it('lässt den strengsten Wert gelten, bis ihn der Nutzer setzt, auch wenn ein anderer Wert die Datei neu anlegt', async () => {
    const { layer, store } = setUp()
    store.breakPlace(appPlace, 'corrupt')
    expect(await layer.set('core.exampleToggle', false, core)).toEqual({ value: false })
    expect(layer.current('core.exampleServer')).toBe(false)
    expect(await layer.set('core.exampleServer', true, owner)).toEqual({ value: true })
    expect(layer.current('core.exampleServer')).toBe(true)
  })

  it('liest nach einem Fehler des Systems neu', () => {
    const { layer, store } = setUp()
    store.breakPlace(appPlace, 'io')
    expect(layer.current('core.exampleServer')).toBe(false)
    store.breakPlace(appPlace, 'corrupt')
    store.write(appPlace, 'core.exampleServer', true)
    expect(layer.current('core.exampleServer')).toBe(true)
  })
})

describe('Melden', () => {
  it('meldet jede Änderung einmal, im Kern und als Ereignis, je Ordner mit der Umgebung und nie mit dem Wert', async () => {
    const { layer, events } = setUp()
    const heard = vi.fn()
    const stop = layer.watch(heard)
    await layer.set('core.exampleToggle', false, core)
    await layer.set('core.exampleLocal', 'x', { ...owner, folder })
    await layer.set('core.exampleFolder', 'doku', { caller: { kind: 'external' }, folder })
    expect(heard.mock.calls).toEqual([
      [{ key: 'core.exampleToggle' }],
      [{ key: 'core.exampleLocal', folder }],
      [{ key: 'core.exampleFolder', folder }]
    ])
    expect(expectEvent(events, 'setting.changed').map(({ payload }) => payload)).toEqual([
      { key: 'core.exampleToggle' },
      { key: 'core.exampleLocal', environment: folder },
      { key: 'core.exampleFolder', environment: folder }
    ])
    stop()
    await layer.set('core.exampleToggle', true, core)
    expect(heard).toHaveBeenCalledTimes(3)
  })

  it('meldet nichts, wenn der Wert schon gilt', async () => {
    const { layer, store, events } = setUp()
    // Die Vorgabe ausdrücklich gewählt: Sie steht danach in der Datei, geändert hat sich nichts.
    expect(await layer.set('core.exampleToggle', true, core)).toEqual({ value: true })
    expect(store.read(appPlace)).toEqual({ values: { 'core.exampleToggle': true } })
    await layer.set('core.exampleToggle', true, core)
    expectNoEvent(events, 'setting.changed')
  })

  it('schreibt gleichzeitige Änderungen im Projekt nacheinander und meldet beide', async () => {
    const { layer, events } = setUp()
    await Promise.all([
      layer.set('core.exampleFolder', 'a', { ...core, folder }),
      layer.set('core.exampleFolder', 'b', { ...core, folder })
    ])
    expect(await layer.get('core.exampleFolder', folder)).toEqual({ value: 'b', source: 'stored' })
    expect(expectEvent(events, 'setting.changed')).toHaveLength(2)
  })
})

/** Je Geltung ein Schlüssel; der Wert liegt schon in der Datei. */
const PLACES = [
  { key: 'core.exampleServer', place: appPlace, chosen: true, another: false },
  // Der gespeicherte Wert ist hier der strengste: Nur „ungültig“ unterscheidet ihn von dem, was vorher galt.
  { key: 'core.exampleServer', place: appPlace, chosen: false, another: true },
  { key: 'core.exampleAccess', place: localPlace(folder), chosen: { everyone: 'see' }, another: {} },
  { key: 'core.exampleFolder', place: { folder, owner: 'core' }, chosen: 'doku', another: 'x' }
] as const

describe.each(PLACES)('Melden, wenn $key ($chosen) hier anders gelesen wurde, als die Datei jetzt sagt', (one) => {
  const { key, place, chosen, another } = one
  const byOwner = { ...owner, folder }

  /** Die Datei enthält `chosen`; `during` beschreibt, was beim ersten Lesen dort steht. */
  async function readBefore(during: 'corrupt' | 'io' | typeof another) {
    const files = memorySettingValues()
    const put = (value: unknown) =>
      'owner' in place ? files.writeProject(place, key, value) : files.write(place, key, value)
    await put(chosen)
    const broken = memorySettingValues()
    if (during === 'corrupt' || during === 'io') broken.breakPlace(place, during)
    let store = during === 'corrupt' || during === 'io' ? broken : files
    if (store === files) await put(during)
    const setup = setUp({
      ...files,
      read: (at) => store.read(at),
      readProject: (at) => store.readProject(at)
    })
    const first = await setup.layer.get(key, folder)
    store = files
    await put(chosen)
    return { ...setup, files, first }
  }

  it.each(['io', 'corrupt'] as const)('nach %s meldet das Setzen des gespeicherten Werts einmal', async (reason) => {
    const { layer, events, first } = await readBefore(reason)
    expect(first).toMatchObject({ invalid: true })
    expect(await layer.set(key, chosen, byOwner)).toEqual({ value: chosen })
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
    // Danach gilt wieder: gleicher Wert, keine Meldung.
    await layer.get(key, folder)
    await layer.set(key, chosen, byOwner)
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })

  it('auch wenn dazwischen ein anderer schon den lesbaren Wert las', async () => {
    const { layer, events } = await readBefore('io')
    await layer.get(key, folder)
    await layer.set(key, chosen, byOwner)
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })

  it('meldet einmal, wenn der Nutzer den lesbaren Wert ändert', async () => {
    const { layer, events } = await readBefore('io')
    expect(await layer.set(key, another, byOwner)).toEqual({ value: another })
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })

  it('meldet den lesbaren Wert auch, wenn das Schreiben scheitert', async () => {
    const { layer, events, files } = await readBefore('io')
    files.failWrites('io')
    expect(await layer.set(key, another, byOwner)).toEqual({ reason: 'failed' })
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })

  it('meldet einen gültigen Wert, den inzwischen ein anderer schrieb', async () => {
    const { layer, events, first } = await readBefore(another)
    expect(first).toEqual({ value: another, source: 'stored' })
    await layer.set(key, chosen, byOwner)
    expect(expectEvent(events, 'setting.changed')).toHaveLength(1)
  })
})

describe('Was keine Einstellung ist (E131, E136)', () => {
  it.each(['sidebarWidth', 'core.sidebarWidth', 'agentApiAccess', APP_FILES.workflowPolicy, 'agent-api/clients.json'])(
    '%s bleibt draußen: `unknown-key`, auch für den Besitzer und wenn es in der Datei steht',
    async (key) => {
      const { layer, store } = setUp(memorySettingValues({ [key]: 1 }))
      expect(await layer.set(key, 2, { ...owner, folder })).toEqual({ reason: 'unknown-key' })
      expect(await layer.get(key, folder)).toEqual({ reason: 'unknown-key' })
      expect(store.read(appPlace)).toEqual({ values: { [key]: 1 } })
    }
  )
})

it('nimmt auch Definitionen ohne genaue Typen, etwa aus einem Manifest', async () => {
  const definitions: SettingDefinitions = {
    'probe.grenze': { kind: 'number', scope: 'folder', default: 1, title: 'grenze' }
  }
  const store = memorySettingValues()
  const layer = createSettingsLayer({
    definitions,
    store,
    events: eventPath().path,
    log: { error: vi.fn(), info: vi.fn() }
  })
  expect(await layer.set('probe.grenze', 3, { caller: { kind: 'plugin' }, folder })).toEqual({ value: 3 })
  expect(await store.readProject({ folder, owner: 'probe' })).toEqual({ values: { 'probe.grenze': 3 } })
})
