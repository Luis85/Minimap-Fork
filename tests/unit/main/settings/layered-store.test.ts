/** Eine Tür, zwei Ablagen (app-rahmen/120): Für Fenster, Menüs und Fachmodule bleibt alles, wie es war. */
import { describe, expect, it, vi } from 'vitest'
import { settings as contract } from '@src/shared/contract/settings'
import { coreSettings } from '@src/shared/setting-definitions/core'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { APP_FILES } from '@src/main/ports/app-data'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import { createSecretBox, createSettingsLayer, noWorktrees, openSettings } from '@src/main/settings'
import { memoryAppData } from '@tests/fakes/app-data'
import { memorySecretStore } from '@tests/fakes/secret-store'
import { appPlace, memorySettingValues } from '@tests/fakes/setting-values'

const core = { caller: { kind: 'core' } } as const

function setUp(old: Record<string, unknown> = {}) {
  const { appData, files } = memoryAppData({ [APP_FILES.settings]: old })
  const values = memorySettingValues()
  const local = localEvents(vi.fn())
  const events = { publish: createEventSink({ boot: 'test', now: () => 0, outlets: [local] }).publish, on: local.on }
  const log = { error: vi.fn(), info: vi.fn() }
  const broadcast = vi.fn()
  const layer = createSettingsLayer({ definitions: coreSettings, store: values, events, log })
  const base = {
    layer,
    secrets: createSecretBox(memorySecretStore(), log),
    worktrees: noWorktrees,
    paths: 'posix'
  } as const
  const settings = openSettings({ store: jsonSettings(appData), base, broadcast, log })
  const heard: string[] = []
  settings.onSet((key) => heard.push(key))
  return { settings, layer, values, broadcast, log, heard, old: () => files.get(APP_FILES.settings) }
}

describe('Setzen durch die Tür der Fenster', () => {
  it('schreibt Umgezogenes in die Schicht, den Rest in die alte Datei, und meldet beides gleich', () => {
    const { settings, values, broadcast, heard, old } = setUp()
    settings.set('autoSave', true)
    settings.set('workflowLayout', 'list')
    expect(values.read(appPlace)).toMatchObject({ values: { 'core.autoSave': true } })
    expect(old()).toEqual({ workflowLayout: 'list' })
    expect(heard).toEqual(['autoSave', 'workflowLayout'])
    expect(broadcast.mock.calls).toEqual([
      [contract.changed, { key: 'autoSave', value: true }],
      [contract.changed, { key: 'workflowLayout', value: 'list' }]
    ])
  })

  it('meldet jede Änderung auch als setting.changed, einmal', () => {
    const { settings, layer } = setUp()
    const changes: unknown[] = []
    layer.watch((change) => changes.push(change))
    settings.set('language', 'de')
    settings.set('language', 'de')
    expect(changes).toEqual([{ key: 'core.language' }])
  })

  it('hält eine Wahl, die sich nicht speichern lässt, bis zum Beenden, wie bisher', () => {
    const { settings, values, broadcast, log } = setUp()
    values.failWrites('io')
    settings.set('language', 'de')
    expect(settings.get('language')).toBe('de')
    expect(settings.isSaved('language')).toBe(false)
    expect(broadcast).toHaveBeenCalledExactlyOnceWith(contract.changed, { key: 'language', value: 'de' })
    expect(log.error).toHaveBeenCalledWith('settings.write', 'refused')
    values.failWrites(undefined)
    settings.set('language', 'en')
    expect(settings.isSaved('language')).toBe(true)
  })
})

describe('Setzen durch eine andere Tür der Schicht', () => {
  it('erreicht Fenster und Zuhörer unter dem alten Namen, einmal', async () => {
    const { settings, layer, broadcast, heard } = setUp({ closeButton: 'tray' })
    expect(settings.get('closeButton')).toBe('tray')
    await layer.set('core.closeButton', 'quit', core)
    await layer.set('core.closeButton', 'quit', core)
    expect(settings.get('closeButton')).toBe('quit')
    expect(heard).toEqual(['closeButton'])
    expect(broadcast).toHaveBeenCalledExactlyOnceWith(contract.changed, { key: 'closeButton', value: 'quit' })
  })

  it('kommt auch an, wenn sie erst beim eigenen Setzen auffällt', () => {
    const { settings, values, broadcast } = setUp({ language: 'en' })
    expect(settings.get('language')).toBe('en')
    // Ein zweiter Prozess.
    values.write(appPlace, 'core.language', 'de')
    settings.set('autoSave', true)
    expect(settings.get('language')).toBe('de')
    expect(broadcast).toHaveBeenCalledWith(contract.changed, { key: 'language', value: 'de' })
  })
})
