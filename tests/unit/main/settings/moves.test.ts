/** Der Umzug alter Schlüssel in die Einstellungsschicht (app-rahmen/120, A28), an Profilen auf der Platte. */
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonSettingValues } from '@src/main/adapters/app-data/setting-values'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { APP_FILES, type AppData, type AppFile } from '@src/main/ports/app-data'
import { createSecretBox, createSettings, createSettingsLayer, noWorktrees, openSettings } from '@src/main/settings'
import { MOVES, moveSettings, type SettingsMove } from '@src/main/settings/moves'
import { coreSettings, defineSettings } from '@src/shared/setting-definitions/core'
import type { SettingDefinitions } from '@src/shared/setting-definitions/definition'
import { settingDefaults, type SettingKey } from '@src/shared/settings'
import { memoryFiles } from '@tests/fakes/memory-files'
import { memorySecretStore } from '@tests/fakes/secret-store'

const fixture = 'fixtures/app-settings/settings-core-before-move.json'
const OLD = 'settings.json'
const NEW = 'setting-values.json'
const FOLDERS = 'folder-settings.json'
const BACKUP = 'settings-before-1.json'

let folder = ''
const at = (name: string) => join(folder, name)
const text = (name: string) => readFileSync(at(name), 'utf8')
const json = (name: string) => JSON.parse(text(name)) as Record<string, unknown>
/** Alle Dateien des Profils mit Inhalt, ohne die der Sperre. */
const profile = () =>
  Object.fromEntries(
    readdirSync(folder)
      .filter((name) => !name.endsWith('.lock'))
      .map((name) => [name, text(name)])
  )
const log = { error: vi.fn(), info: vi.fn(), warn: vi.fn(), debug: vi.fn() }
const disk = () => createAppData((name) => at(name), log)
const silent = { publish: vi.fn(), on: () => () => {} }

const layerOver = <const D extends SettingDefinitions>(definitions: D, data: AppData = disk()) =>
  createSettingsLayer({ definitions, store: jsonSettingValues(data, memoryFiles({}), 'posix'), events: silent, log })

/** Ein Start der App. */
const start = (data: AppData = disk()) =>
  openSettings({
    store: jsonSettings(data),
    base: {
      layer: layerOver(coreSettings, data),
      secrets: createSecretBox(memorySecretStore(), log),
      worktrees: noWorktrees,
      paths: 'posix'
    },
    broadcast: vi.fn(),
    log
  })
/** Ein Start der App vor dem Umzug. */
const startBefore = () => createSettings({ store: jsonSettings(disk()), broadcast: vi.fn(), log })

/** Schreiben in `failing` scheitert und alles danach auch: Dort bricht die App ab. */
function breaking(failing: AppFile): AppData {
  const data = disk()
  let isBroken = false
  const update: AppData['update'] = (file, ...rest) => {
    isBroken ||= file === failing
    return isBroken ? { ok: false, reason: 'io' } : data.update(file, ...rest)
  }
  return { ...data, update }
}

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-umzug-'))
  vi.clearAllMocks()
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const moved = Object.keys(MOVES[0].keys) as (keyof (typeof MOVES)[0]['keys'])[]

describe('Ein altes Profil', () => {
  beforeEach(() => copyFileSync(fixture, at(OLD)))

  it('behält jeden Wert, unter altem Namen im Fenster und unter neuem in der Datei', () => {
    const old = json(OLD)
    // Jeder Schlüssel des Profils weicht von seiner Vorgabe ab: Ein vergessener fiele auf.
    for (const name of moved) expect(old[name], name).not.toEqual(settingDefaults()[name])
    const before = startBefore().all()
    expect(start().all()).toEqual(before)
    const stored = json(NEW)
    for (const name of moved) expect(stored[`core.${name}`], name).toEqual(old[name])
    // `disabledPlugins` steht auch darin und zieht mit den Rechten um (`rights-move.test.ts`).
    const others = Object.keys(stored).filter((key) => key.startsWith('core.') && !moved.some((name) => key === `core.${name}`)) // prettier-ignore
    expect(others).toEqual(['core.pluginSwitches'])
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).not.toHaveBeenCalled()
  })

  it('lässt die alte Datei unverändert und legt eine Kopie der umgezogenen Werte daneben', () => {
    start()
    expect(text(OLD)).toBe(readFileSync(fixture, 'utf8'))
    const old = json(OLD)
    // Die Fassung der Datei setzt `AppData`.
    expect(json(BACKUP)).toEqual({ version: 1, ...Object.fromEntries(moved.map((name) => [name, old[name]])) })
  })

  it('schreibt keinen Klartext eines MCP-Servers in die Kopie (E134)', () => {
    const servers = [{ name: 'a', command: 'a', env: { SCHLUESSEL: 'klartext-global' } }]
    const folders = { '/p': [{ name: 'b', command: 'b', env: { SCHLUESSEL: 'klartext-ordner' } }] }
    writeFileSync(at(OLD), JSON.stringify({ ...json(OLD), ollamaMcpServers: servers, ollamaFolderMcpServers: folders }))
    start()
    expect(json(BACKUP)).toMatchObject({ language: 'en' })
    for (const name of [BACKUP, NEW]) expect(text(name), name).not.toMatch(/klartext|SCHLUESSEL/)
  })

  it('zieht einmal um: Ein zweiter Lauf ändert nichts, auch wenn eine ältere App die alte Datei änderte', () => {
    start().set('language', 'de')
    const after = profile()
    start()
    expect(profile()).toEqual(after)
    writeFileSync(at(OLD), JSON.stringify({ ...json(OLD), language: 'system', autoSave: false }))
    const { [OLD]: _old, ...others } = after
    const again = start()
    expect([again.get('language'), again.get('autoSave')]).toEqual(['de', true])
    expect(profile()).toMatchObject(others)
  })

  it.each([
    ['beim Sichern', BACKUP, [OLD]],
    ['beim Schreiben der neuen Werte', NEW, [OLD, BACKUP]]
  ] as const)('gilt nach einem Abbruch %s weiter, und der nächste Start holt den Umzug nach', (_case, file, left) => {
    const before = startBefore().all()
    const interrupted = start(breaking(file))
    expect(Object.keys(profile()).sort()).toEqual([...left].sort())
    expect(text(OLD)).toBe(readFileSync(fixture, 'utf8'))
    expect(interrupted.all()).toEqual(before)
    expect(log.error).toHaveBeenCalledWith('setting-values.move', 'io')

    expect(start().all()).toEqual(before)
    expect(json(NEW)).toMatchObject({ 'core.language': 'en', 'core.ollamaPort': 11500 })
  })

  it('schreibt eine Wahl nach einem Abbruch neu; der nachgeholte Umzug lässt sie stehen', () => {
    // Nur der Umzug scheitert, ein einzelner Wert danach nicht.
    const data = disk()
    let isMoving = true
    const update: AppData['update'] = (...change) => (isMoving ? { ok: false, reason: 'io' } : data.update(...change))
    const interrupted = start({ ...data, update })
    isMoving = false
    interrupted.set('language', 'de')
    expect(json(NEW)).toEqual({ version: 1, 'core.language': 'de' })
    const next = start()
    expect([next.get('language'), next.get('closeButton')]).toEqual(['de', 'quit'])
  })

  it('verliert die Umgezogenen nicht, wenn die alte Datei danach kaputtgeht', () => {
    start()
    writeFileSync(at(OLD), '{ kaputt')
    const settings = start()
    expect(settings.get('language')).toBe('en')
    expect(settings.get('workflowLayout')).toBe('board')
  })
})

describe('Was in der alten Datei nicht passt', () => {
  it('kommt unverändert herüber und gilt wie bisher', () => {
    const old = {
      ribbonOrder: ['features', 'verschwunden', 'workspace'],
      ollamaContexts: { a: 600, b: 1 },
      autoSave: 'ja'
    }
    writeFileSync(at(OLD), JSON.stringify(old))
    const before = startBefore().all()
    expect(start().all()).toEqual(before)
    expect(json(NEW)).toMatchObject(Object.fromEntries(Object.entries(old).map(([key, one]) => [`core.${key}`, one])))
    expect(log.info).toHaveBeenLastCalledWith('setting-values.invalid', { keys: ['core.autoSave'] })
  })

  it('kommt mit dem Wert, der bisher galt, wenn die Schicht es anders läse', () => {
    writeFileSync(at(OLD), JSON.stringify({ contextThresholds: [10, 20, 30, 40] }))
    expect(startBefore().get('contextThresholds')).toEqual([10, 20, 30])
    expect(start().get('contextThresholds')).toEqual([10, 20, 30])
    expect(json(BACKUP)).toMatchObject({ contextThresholds: [10, 20, 30, 40] })
  })
})

it.each([
  ['fehlt', undefined],
  ['kaputt ist', '{ kaputt'],
  ['von einer neueren App kommt', '{"version":99,"language":"en"}']
])('schreibt nichts, wenn die alte Datei %s', (_case, stored) => {
  if (stored !== undefined) writeFileSync(at(OLD), stored)
  const settings = start()
  expect(settings.get('language')).toBe('system')
  expect(profile()).toEqual(stored === undefined ? {} : { [OLD]: stored })
  // Repariert der Nutzer die Datei, zieht der nächste Start um.
  writeFileSync(at(OLD), '{"language":"en"}')
  expect(start().get('language')).toBe('en')
})

describe('Der Weg der Schicht (E325)', () => {
  const step = { version: 1, values: { 'core.language': 'en', 'core.ollamaPort': 11500 } }
  const none = () => undefined

  it('schreibt, was fehlt, und lässt stehen, was da ist', () => {
    writeFileSync(at(NEW), '{"version":1,"core.language":"de"}')
    const layer = layerOver(coreSettings)
    expect(layer.hasMoved(1)).toBe(false)
    layer.move(step, none)
    expect(json(NEW)).toEqual({ version: 1, 'core.language': 'de', 'core.ollamaPort': 11500, $moved: [1] })
    expect([layer.current('core.language'), layer.hasMoved(1)]).toEqual(['de', true])
  })

  it.each([
    ['kaputten', '{ kaputt', 'corrupt'],
    ['neueren', '{"version":99}', 'unsupported-version']
  ])('schreibt nichts in eine unlesbare: %s', (_case, stored, reason) => {
    writeFileSync(at(NEW), stored)
    const layer = layerOver(coreSettings)
    layer.move(step, none)
    expect(profile()).toEqual({ [NEW]: stored })
    expect(log.error).toHaveBeenCalledWith('setting-values.move', reason)
    // Auch im Speicher tritt der alte Wert nicht an die Stelle eines unlesbaren.
    expect(layer.current('core.language')).toBe('system')
  })

  it('schreibt nichts in eine Datei, die eine kaputte ersetzt, und nennt das bei keinem Start einen Fehler', () => {
    const stored = '{"version":1,"$replaced":true,"core.autoSave":true}'
    writeFileSync(at(NEW), stored)
    const layer = layerOver(coreSettings)
    layer.move(step, none)
    expect(profile()).toEqual({ [NEW]: stored })
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).toHaveBeenCalledWith('setting-values.move', { reason: 'replaced' })
    expect(layer.current('core.language')).toBe('system')
  })

  it('nimmt kein Geheimnis mit: Der Klartext bleibt, wo er war', () => {
    const definitions = defineSettings({
      ...coreSettings,
      'core.token': { kind: 'secret', scope: 'app', title: 'menu.file.autoSave' }
    })
    writeFileSync(at(OLD), '{"language":"en","ollamaModel":"klartext"}')
    const steps: SettingsMove[] = [{ version: 7, keys: { language: 'core.language', ollamaModel: 'core.token' } }]
    moveSettings({ layer: layerOver(definitions), source: jsonSettings(disk()), definitions, steps })
    expect(json(NEW)).toEqual({ version: 1, 'core.language': 'en', $moved: [7] })
    expect(json('settings-before-7.json')).toEqual({ version: 1, language: 'en' })
  })

  it('prüft unter der Sperre: Was ein anderer nach dem Lesen schrieb, bleibt', () => {
    const data = disk()
    const update: AppData['update'] = (file, ...rest) => {
      if (file === APP_FILES.settingValues) writeFileSync(at(NEW), '{"version":1,"core.language":"de","$moved":[1]}')
      return data.update(file, ...rest)
    }
    const layer = layerOver(coreSettings, { ...data, update })
    layer.move(step, none)
    expect(json(NEW)).toEqual({ version: 1, 'core.language': 'de', $moved: [1] })
    expect(layer.current('core.language')).toBe('de')
  })

  it('bringt Werte mit Rechten herüber, ungültige so, dass der strengste Wert gilt', () => {
    const rights = { rights: true, scope: 'app', title: 'menu.file.autoSave' } as const
    const definitions = defineSettings({
      'core.server': { ...rights, kind: 'toggle', default: true, strictest: false },
      'core.hidden': { ...rights, kind: 'list', item: { kind: 'choice', options: [{ value: 'features' }] }, default: ['features'], strictest: [] } // prettier-ignore
    })
    writeFileSync(at(OLD), JSON.stringify({ mcpServerInbox: 'ja', ribbonHidden: ['features', 'fremd'] }))
    const steps: SettingsMove[] = [{ version: 7, keys: { mcpServerInbox: 'core.server', ribbonHidden: 'core.hidden' } }]
    const layer = layerOver(definitions)
    moveSettings({ layer, source: jsonSettings(disk()), definitions, steps })
    expect([layer.current('core.server'), layer.current('core.hidden')]).toEqual([false, []])
    expect(json(NEW)).toMatchObject({ 'core.server': 'ja', 'core.hidden': ['features', 'fremd'], $moved: [7] })
  })
})

describe('Schritte', () => {
  const [first] = MOVES
  const title = 'menu.file.autoSave'
  /** So hängt ein Folgeticket seine Schlüssel an. */
  const second = { version: 90, keys: { sidebarWidth: 'core.sidebarWidth' } } as const
  const definitions = defineSettings({
    ...coreSettings,
    'core.sidebarWidth': { kind: 'number', scope: 'app', default: null, nullable: true, title }
  })
  const run = (steps: readonly SettingsMove[]) => {
    const layer = layerOver(definitions)
    moveSettings({ layer, source: jsonSettings(disk()), definitions, steps })
    return layer
  }
  beforeEach(() => copyFileSync(fixture, at(OLD)))

  it('laufen nacheinander, auch wenn der zweite erst mit einer späteren Fassung kommt', () => {
    start()
    const { [NEW]: before } = profile()
    const layer = run([first, second])
    const { 'core.sidebarWidth': width, $moved, ...rest } = json(NEW)
    const { $moved: _first, ...sooner } = JSON.parse(before!) as Record<string, unknown>
    expect([width, $moved]).toEqual([320, [1, 2, 4, 90]])
    expect(rest).toEqual(sooner)
    expect([layer.current('core.sidebarWidth'), layer.current('core.language')]).toEqual([320, 'en'])
    expect(Object.keys(profile()).sort()).toEqual(
      [FOLDERS, NEW, BACKUP, 'settings-before-2.json', 'settings-before-3.json', 'settings-before-90.json', OLD].sort()
    )
  })

  it('laufen jeder für sich, gleich in welcher Folge', () => {
    run([second])
    expect(json(NEW)).toEqual({ version: 1, 'core.sidebarWidth': 320, $moved: [90] })
    run([first, second])
    expect(json(NEW)).toMatchObject({ 'core.sidebarWidth': 320, 'core.language': 'en', $moved: [90, 1] })
  })

  it('merkt sich auch einen Schritt ohne Werte, ohne eine Kopie anzulegen', () => {
    writeFileSync(at(OLD), '{"workflowLayout":"list"}')
    start()
    expect(json(NEW)).toEqual({ version: 1, $moved: [1, 2, 4] })
    expect(json(FOLDERS)).toEqual({ version: 1, $moved: [3, 5] })
    expect(Object.keys(profile()).sort()).toEqual([FOLDERS, NEW, OLD].sort())
  })

  it('haben je eine eigene Fassung, und kein Schlüssel zieht zweimal um', () => {
    const steps: readonly SettingsMove[] = MOVES
    const versions = steps.map(({ version }) => version)
    expect(new Set(versions).size).toBe(versions.length)
    const keys = steps.flatMap((step) => Object.keys(step.keys) as SettingKey[])
    expect(new Set(keys).size).toBe(keys.length)
  })
})
