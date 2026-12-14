import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import type { Environment } from '@src/shared/environment'
import { settingDefaults } from '@src/shared/settings'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSessionFilters } from '@src/renderer/src/stores/session-filters'
import { useSettingsStore } from '@src/renderer/src/stores/settings'

/** Die Fake-API dieses Tests (`tests/unit/setup-dom.ts` legt je Test eine frische an). */
let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
})
vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const inFolder = (path: string): void => {
  useEnvironmentStore().environment = { path, name: path } as Environment
}

describe('Anzeige des Session-Baums (app-rahmen/73)', () => {
  it('ist ohne Wahl gruppiert und setzt keinen Filter', () => {
    inFolder('C:/a')
    const filters = useSessionFilters()
    expect(filters.grouping).toBe('grouped')
    filters.grouping = 'flat'
    expect(filters.active).toBe(false)
  })

  it('merkt sich die Wahl je Ordner in den Einstellungen', () => {
    inFolder('C:/a')
    const filters = useSessionFilters()
    filters.grouping = 'flat'
    expect(filters.grouping).toBe('flat')
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'sessionTreeGrouping', value: { 'C:/a': 'flat' } })
    inFolder('C:/b')
    expect(filters.grouping).toBe('grouped')
  })

  it('liest das Gemerkte nach dem Neustart; ein fremder Wert gilt als gruppiert', async () => {
    api.settings.all.mockResolvedValue({
      ...settingDefaults(),
      sessionTreeGrouping: { 'C:/a': 'flat', 'C:/b': 'tabelle' as 'flat' }
    })
    inFolder('C:/a')
    const filters = useSessionFilters()
    useSettingsStore().follow()
    await vi.waitFor(() => expect(filters.grouping).toBe('flat'))
    inFolder('C:/b')
    expect(filters.grouping).toBe('grouped')
  })

  it('gilt ohne Umgebung nur im Fenster', () => {
    const filters = useSessionFilters()
    filters.grouping = 'flat'
    expect(filters.grouping).toBe('flat')
    expect(api.settings.set).not.toHaveBeenCalled()
  })
})
