/** Schalter in einem Fenster mit älterem Stand, fehlender Abhängigkeit oder Startfehler. */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, expect, it, vi } from 'vitest'
import { useExtensionList } from '@src/renderer/src/composables/use-extension-list'
import { reportError } from '@src/renderer/src/errors/report-error'
import { isEnabled } from '@src/renderer/src/extensions/extension-view'
import { usePluginFailuresStore } from '@src/renderer/src/stores/plugin-failures'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { contract } from '@src/shared/contract'
import { MAX_PLUGIN_SWITCHES, settingDefaults } from '@src/shared/settings'
import { fakeApi, useFakeApi } from '../../../api-module'
import { createFakeApi } from '../../../fake-api'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const extension = (id: string, uses: string[] = []) => ({
  id,
  place: 'folder' as const,
  state: { kind: 'ready' as const },
  manifest: { id, name: id, version: '1.0.0', minAppVersion: '0.1.0', uses, messages: { en: {} } }
})

beforeEach(async () => {
  const previous = fakeApi()
  const api = useFakeApi(createFakeApi())
  setActivePinia(createPinia())
  vi.mocked(reportError).mockClear()
  api.answer(contract.userExtensions.list, () => [extension('posteingang')])
  api.answer(contract.extensionApi.settings, () => ({ app: {}, folder: {} }))
  api.answer(contract.settings.all, () => ({
    ...settingDefaults(),
    pluginSwitches: { zeichnung: 'on', posteingang: 'off' }
  }))
  const settings = useSettingsStore()
  settings.follow()
  await settings.initialRead()
  return () => {
    useFakeApi(previous)
  }
})

it('beim Einschalten geht der alte Stand der Zeichnung nicht mit, die Antwort gilt für beide', async () => {
  const api = fakeApi()
  const settings = useSettingsStore()
  const list = useExtensionList()
  await vi.waitFor(() => expect(list.entries.value.find(({ id }) => id === 'posteingang')?.state.kind).toBe('off'))
  await list.toggle('posteingang', true)
  expect(api.settings.set).toHaveBeenCalledExactlyOnceWith({ key: 'pluginSwitches', value: { posteingang: 'on' } })
  expect(settings.values.pluginSwitches).toEqual({ zeichnung: 'on', posteingang: 'on' })
  const value = { zeichnung: 'off', posteingang: 'on', weitere: 'off' } as const
  api.emit('settings.changed', { key: 'pluginSwitches', value })
  expect(settings.values.pluginSwitches).toEqual(value)
})

it.each(['fehlt', 'posteingang'])('„braucht %s“ ist eingeschaltet und löst seine Freigabe ein', async (dependency) => {
  const api = fakeApi()
  api.answer(contract.userExtensions.list, () => [extension('posteingang'), extension('nutzer', [dependency])])
  api.answer(contract.app.mayDisablePlugin, () => ({ round: 5 }))
  const list = useExtensionList()
  const state = () => list.entries.value.find(({ id }) => id === 'nutzer')?.state
  await vi.waitFor(() => expect(state()).toEqual({ kind: 'needs', dependency }))
  expect(isEnabled(state()!)).toBe(true)
  await list.toggle('nutzer', false)
  const value = { zeichnung: 'on', posteingang: 'off', nutzer: 'off' } as const
  expect(api.app.mayDisablePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'nutzer' })
  expect(api.settings.set).toHaveBeenCalledExactlyOnceWith({ key: 'pluginSwitches', value, round: 5 })
  expect(state()?.kind).toBe('needs')
  api.emit('settings.changed', { key: 'pluginSwitches', value })
  expect(state()).toEqual({ kind: 'off' })
})

it('wird der letzte Platz während der Frage belegt, geht die Runde zum Abbruch zurück', async () => {
  const api = fakeApi()
  const list = useExtensionList()
  const full = Object.fromEntries(Array.from({ length: MAX_PLUGIN_SWITCHES }, (_, i) => ['e-' + i, 'off'] as const))
  api.answer(contract.app.mayDisablePlugin, () => {
    api.emit('settings.changed', { key: 'pluginSwitches', value: full })
    return { round: 9 }
  })
  await list.toggle('zeichnung', false)
  expect(api.settings.set).toHaveBeenCalledExactlyOnceWith({ key: 'pluginSwitches', value: {}, round: 9 })
  expect(useSettingsStore().values.pluginSwitches).toEqual(full)
})

it.each(['Nein', 'Fehler', 'Runde'])('der erneute Start wartet auf die Freigabe zum Aus (%s)', async (answer) => {
  const api = fakeApi()
  api.answer(contract.app.pluginFailures, () => [{ id: 'zeichnung', reason: 'load-failed' }])
  api.answer(contract.app.mayDisablePlugin, () => {
    if (answer === 'Fehler') throw new Error('Verbindung weg')
    return answer === 'Nein' ? false : { round: 8 }
  })
  const list = useExtensionList()
  await vi.waitFor(() => expect(usePluginFailuresStore().failures.get('zeichnung')).toBe('load-failed'))
  await list.toggle('zeichnung', true)
  expect(api.app.mayDisablePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'zeichnung' })
  if (answer === 'Runde') {
    expect(api.settings.set).toHaveBeenCalledExactlyOnceWith({
      key: 'pluginSwitches',
      value: { zeichnung: 'off', posteingang: 'off' },
      round: 8,
      retry: true
    })
  } else expect(api.settings.set).not.toHaveBeenCalled()
  expect(reportError).toHaveBeenCalledTimes(answer === 'Fehler' ? 1 : 0)
  expect(useSettingsStore().values.pluginSwitches['zeichnung']).toBe('on')
})
