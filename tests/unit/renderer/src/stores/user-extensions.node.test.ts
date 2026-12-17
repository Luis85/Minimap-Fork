/**
 * Die Nutzer-Erweiterungen im Fenster (erweiterungen/10, Q17): Befehl, Seite und Einstellung erscheinen aus dem
 * Manifest; das Bündel lädt erst beim ersten Gebrauch, über das eigene Protokoll. Aus dem Ordner lädt bis zur
 * Vertrauensfrage (11) nichts. Ein Bündel, das nicht lädt, steht danach als fehlgeschlagen mit Grund.
 */
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { contract } from '@src/shared/contract'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useUserExtensionsStore } from '@src/renderer/src/stores/user-extensions'
import { fakeApi } from '../../../api-module'

const loadBundle = vi.hoisted(() => vi.fn<(url: string) => Promise<unknown>>())
vi.mock('@src/renderer/src/extensions/load-bundle', () => ({ loadBundle }))

const manifest = (id: string) => ({
  id,
  name: id,
  version: '1.0.0',
  minAppVersion: '0.1.0',
  renderer: 'dist/renderer.js',
  contributes: { commands: { zaehlen: { title: 'count' } }, pages: { uebersicht: { title: 'overview' } } },
  settings: { nurOffen: { type: 'boolean', default: true, title: 'openOnly' } },
  messages: { en: { count: 'Count', overview: 'Overview', openOnly: 'Open only' }, de: { count: 'Zählen' } }
})

const page = { render: () => null }
const zaehlen = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  loadBundle.mockReset()
  zaehlen.mockReset()
  const api = fakeApi()
  api.answer(contract.userExtensions.list, () => [
    { id: 'zaehler', place: 'user', state: { kind: 'ready' }, manifest: manifest('zaehler') },
    { id: 'team', place: 'folder', state: { kind: 'untrusted' }, manifest: manifest('team') }
  ])
  api.answer(contract.extensionApi.settings, () => ({ app: { nurOffen: false }, folder: {} }))
})

describe('useUserExtensionsStore (erweiterungen/10)', () => {
  it('Befehl und Seite erscheinen aus dem Manifest, ohne Code zu laden; aus dem Ordner keine', async () => {
    const store = useUserExtensionsStore()
    await store.load()
    expect(store.actions('de').map(({ id, title }) => ({ id, title }))).toEqual([
      { id: 'zaehler.zaehlen', title: 'Zählen' },
      { id: 'zaehler.uebersicht', title: 'Overview' }
    ])
    expect(store.pageTitle('zaehler.uebersicht')).toEqual({ text: 'Overview', lang: 'en' })
    expect(loadBundle).not.toHaveBeenCalled()
  })

  it('die Einstellung kommt mit gespeichertem Wert in die Liste', async () => {
    const store = useUserExtensionsStore()
    await store.load()
    expect(store.entries('de')[0]?.settings).toEqual([
      { key: 'nurOffen', label: { en: 'Open only' }, kind: 'boolean', value: false }
    ])
  })

  it('der Befehl lädt das Bündel beim ersten Gebrauch über minimap-extension, einmal', async () => {
    loadBundle.mockResolvedValue({ default: { commands: { zaehlen }, pages: { uebersicht: page } } })
    const store = useUserExtensionsStore()
    await store.load()
    expect(await store.run('zaehler', 'zaehlen')).toEqual({ ran: true })
    expect(await store.page('zaehler.uebersicht')).toMatchObject({ component: page })
    expect(loadBundle).toHaveBeenCalledOnce()
    expect(loadBundle).toHaveBeenCalledWith('minimap-extension://zaehler/dist/renderer.js')
    expect(zaehlen).toHaveBeenCalledOnce()
  })

  it('vor dem ersten Bündel liegen vue, pinia und die API des Fensters bereit (Q14)', async () => {
    const vue = await import('vue')
    loadBundle.mockImplementation(async () => {
      const shared = (globalThis as unknown as Record<symbol, Record<string, Record<string, unknown>>>)[
        Symbol.for('minimap.shared')
      ]
      expect(shared?.['vue']?.['ref']).toBe(vue.ref)
      expect(typeof shared?.['@minimap/extension-api']?.['defineExtension']).toBe('function')
      return { default: { commands: { zaehlen } } }
    })
    const store = useUserExtensionsStore()
    await store.load()
    expect(await store.run('zaehler', 'zaehlen')).toEqual({ ran: true })
  })

  it('aus dem Ordner und abgeschaltet startet nichts', async () => {
    const store = useUserExtensionsStore()
    await store.load()
    expect(await store.run('team', 'zaehlen')).toEqual({ reason: 'not-running' })
    expect(await store.page('team.uebersicht')).toEqual({ reason: 'not-running' })
    useSettingsStore().set('disabledPlugins', ['zaehler'])
    expect(await store.run('zaehler', 'zaehlen')).toEqual({ reason: 'not-running' })
    expect(store.actions('de')).toEqual([])
    expect(loadBundle).not.toHaveBeenCalled()
  })

  it('aus einem vertrauten Ordner lädt das Bündel mit der Umgebung in der Adresse (erweiterungen/11)', async () => {
    fakeApi().answer(contract.userExtensions.list, () => [
      { id: 'team', place: 'folder', state: { kind: 'ready' }, manifest: manifest('team'), scope: 'f1' }
    ])
    loadBundle.mockResolvedValue({ default: { commands: { zaehlen } } })
    const store = useUserExtensionsStore()
    await store.load()
    expect(await store.run('team', 'zaehlen')).toEqual({ ran: true })
    expect(loadBundle).toHaveBeenCalledWith('minimap-extension://team.f1/dist/renderer.js')
  })

  it('ein Bündel, das nicht lädt: fehlgeschlagen mit Grund, die Beiträge verschwinden, die App läuft weiter', async () => {
    loadBundle.mockRejectedValue(new TypeError('Failed to fetch dynamically imported module'))
    const store = useUserExtensionsStore()
    await store.load()
    expect(await store.run('zaehler', 'zaehlen')).toEqual({ reason: 'load-failed' })
    expect(store.entries('de')[0]?.state).toEqual({ kind: 'failed', reason: 'load-failed' })
    expect(store.actions('de')).toEqual([])
  })
})
