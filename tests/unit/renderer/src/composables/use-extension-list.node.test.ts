import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { useExtensionList } from '@src/renderer/src/composables/use-extension-list'
import { useLeaveGuardsStore } from '@src/renderer/src/stores/leave-guards'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import { contract } from '@src/shared/contract'
import { readSettings } from '@src/shared/settings'

// Eine Probe mit Einstellungen in der Liste der Kern-Erweiterungen (erweiterungen/07, Q18): `SETTINGS` leitet sich
// beim Laden aus ihr ab, die Prüfung beim Speichern liest also ihr Schema.
vi.mock('@src/shared/plugins', async () => {
  const v = await import('valibot')
  const { definePlugin } = await import('@src/shared/plugins/define')
  const probe = definePlugin({
    id: 'probe',
    contract: {},
    messages: { de: {}, en: {} },
    settings: { probeLimit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(9)), 3) },
    menuCommands: {},
    pages: {},
    paneKinds: { probe: { files: ['.probe'] } }
  })
  return { corePlugins: [probe] }
})

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
})

describe('useExtensionList: Einstellungen einer Erweiterung speichern (erweiterungen/07, Q18)', () => {
  it('zeigt das Feld mit der Vorgabe und speichert einen gültigen Wert app-weit', () => {
    const list = useExtensionList()
    expect(list.entries.value[0]?.settings).toEqual([
      { key: 'probeLimit', label: { en: 'probeLimit' }, kind: 'number', value: 3, min: 1, max: 9 }
    ])
    list.setting('probe', 'probeLimit', 5)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'probeLimit', value: 5 })
    expect(list.entries.value[0]?.settings?.[0]).toMatchObject({ value: 5 })
  })

  it('ein ungültiger Wert wird nicht gespeichert, ebenso einer für eine unbekannte Erweiterung', () => {
    const list = useExtensionList()
    list.setting('probe', 'probeLimit', 50)
    list.setting('probe', 'probeLimit', 2.5)
    list.setting('weg', 'probeLimit', 5)
    expect(api.settings.set).not.toHaveBeenCalled()
    expect(useSettingsStore().values).toMatchObject({ probeLimit: 3 })
  })

  it('ein gespeicherter Wert außerhalb des Schemas fällt beim Lesen auf die Vorgabe zurück', () => {
    expect(readSettings({ probeLimit: 50 })).toMatchObject({ values: { probeLimit: 3 }, invalid: ['probeLimit'] })
    expect(readSettings({ probeLimit: 7 }).values).toMatchObject({ probeLimit: 7 })
  })

  it('mit dem Lader (10) alle drei Orte: eingebaut, für alle Ordner, aus diesem Ordner (Q16)', () => {
    expect(useExtensionList().origins).toEqual(['core', 'user', 'folder'])
  })
})

describe('useExtensionList: Nutzer-Erweiterungen (erweiterungen/10)', () => {
  const manifest = (id: string) => ({
    id,
    name: id,
    version: '1.0.0',
    minAppVersion: '0.1.0',
    settings: { grenze: { type: 'number', default: 3, title: 'limit' } },
    messages: { en: { limit: 'Limit' } }
  })

  it('liest beim Erscheinen beide Orte und zeigt sie nach den eingebauten, mit Zustand als Wort', async () => {
    api.answer(contract.userExtensions.list, () => [
      { id: 'zaehler', place: 'user', state: { kind: 'ready' }, manifest: manifest('zaehler') },
      { id: 'zu-neu', place: 'user', state: { kind: 'failed', reason: 'incompatible-version' } },
      { id: 'team', place: 'folder', state: { kind: 'untrusted' }, manifest: manifest('team') }
    ])
    api.answer(contract.extensionApi.settings, () => ({ app: {}, folder: {} }))
    const list = useExtensionList()
    await vi.waitFor(() => expect(list.entries.value).toHaveLength(4))
    expect(list.entries.value.map(({ id, origin, state }) => ({ id, origin, state }))).toEqual([
      { id: 'probe', origin: 'core', state: { kind: 'on' } },
      { id: 'zaehler', origin: 'user', state: { kind: 'on' } },
      { id: 'zu-neu', origin: 'user', state: { kind: 'failed', reason: 'incompatible-version' } },
      { id: 'team', origin: 'folder', state: { kind: 'untrusted' } }
    ])
  })

  it('eine Einstellung einer Nutzer-Erweiterung speichert die API v1 nach ihrem Manifest, nicht settings.json', async () => {
    api.answer(contract.userExtensions.list, () => [
      { id: 'zaehler', place: 'user', state: { kind: 'ready' }, manifest: manifest('zaehler') }
    ])
    api.answer(contract.extensionApi.settings, () => ({ app: {}, folder: {} }))
    api.answer(contract.extensionApi.setSetting, () => ({ saved: true }))
    const list = useExtensionList()
    await vi.waitFor(() => expect(list.entries.value).toHaveLength(2))
    list.setting('zaehler', 'grenze', 5)
    await vi.waitFor(() => expect(list.entries.value[1]?.settings?.[0]).toMatchObject({ value: 5 }))
    expect(api.extensionApi.setSetting).toHaveBeenCalledWith({
      scope: 'app',
      extension: 'zaehler',
      key: 'grenze',
      value: 5
    })
    expect(api.settings.set).not.toHaveBeenCalled()
  })
})

describe('useExtensionList: Abschalten mit ungespeicherten Feldern (erweiterungen/08, Entscheidung des Nutzers)', () => {
  /** Ein Feld mit `a.probe`, dessen Ansicht Ungespeichertes hat und wie eine geänderte Datei fragt. */
  async function unsavedPane(decision: { save?: () => Promise<boolean> } | undefined) {
    const view = useViewStore()
    await view.navigate({ type: 'show', content: { kind: 'file', path: 'a.probe' } })
    const prepare = vi.fn(async () => decision)
    useLeaveGuardsStore().registerLeaveGuard(
      view.panes[0]!.id,
      async () => true,
      () => true,
      prepare
    )
    return prepare
  }

  it('fragt vor dem Schließen wie bei einer geänderten Datei; „Abbrechen“ lässt die Erweiterung an', async () => {
    const prepare = await unsavedPane(undefined)
    await useExtensionList().toggle('probe', false)
    expect(prepare).toHaveBeenCalledOnce()
    expect(api.settings.set).not.toHaveBeenCalled()
    expect(useSettingsStore().values.disabledPlugins).toEqual([])
  })

  it('nach „Speichern“ wird gespeichert, dann geht sie aus', async () => {
    const save = vi.fn(async () => true)
    await unsavedPane({ save })
    await useExtensionList().toggle('probe', false)
    expect(save).toHaveBeenCalledOnce()
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'disabledPlugins', value: ['probe'] })
  })

  it('ohne Felder ihrer Inhaltsarten schaltet sie sofort, ohne zu fragen', () => {
    void useExtensionList().toggle('probe', false)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'disabledPlugins', value: ['probe'] })
  })
})
