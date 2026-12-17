import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SettingsExtensionsGroup from '@src/renderer/src/components/settings/SettingsExtensionsGroup.vue'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { settingDefaults, type SettingValues } from '@src/shared/settings'

async function group(values: Partial<SettingValues> = {}, language: 'de' | 'en' = 'de') {
  const mounted = mountWithApp(SettingsExtensionsGroup, {
    language,
    api: { settings: { all: () => Promise.resolve({ ...settingDefaults(), ...values }) } }
  })
  useSettingsStore().follow()
  await flushPromises()
  return mounted
}

const row = (wrapper: Awaited<ReturnType<typeof group>>['wrapper']) => wrapper.get('[data-extension="system-monitor"]')

describe('Einstellungen › Erweiterungen (erweiterungen/07, Abnahme 06)', () => {
  it('zeigt die Kern-Erweiterungen mit Schalter, Namen, Kennung und Status als Wort, dazu die festen Kernteile', async () => {
    const { wrapper } = await group()
    expect(wrapper.findAll('h3').map((heading) => heading.text())).toEqual(['Eingebaut'])
    expect(row(wrapper).get('.name').text()).toBe('Systemmonitor')
    expect(row(wrapper).get('.meta').text()).toBe('system-monitor')
    expect(row(wrapper).get('.state').text()).toBe('an')
    expect(row(wrapper).get<HTMLInputElement>('input[name="extension-system-monitor"]').element.checked).toBe(true)
    expect(wrapper.get('.fixed').text()).toBe(
      'Immer anSessions · Terminal · Dateien · Feature Backlog · Fenster · Einrichtung'
    )
    // Ohne Fehlschlag keine Summenzeile, ohne Lader (10) keine Orte der Nutzer, ohne 13 keine Entwicklung.
    expect(wrapper.find('.summary').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Für alle Ordner')
    expect(wrapper.text()).not.toContain('Entwicklung')
    wrapper.unmount()
  })

  it('der Schalter schaltet ohne Neustart aus und wieder an: gemerkt in disabledPlugins, Status folgt', async () => {
    const { wrapper, api } = await group()
    const box = row(wrapper).get('input[name="extension-system-monitor"]')
    await box.setValue(false)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'disabledPlugins', value: ['system-monitor'] })
    expect(row(wrapper).get('.state').text()).toBe('aus')
    expect(row(wrapper).attributes('data-state')).toBe('off')
    await box.setValue(true)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'disabledPlugins', value: [] })
    expect(row(wrapper).get('.state').text()).toBe('an')
    wrapper.unmount()
  })

  it('liest den gemerkten Zustand nach einem Neustart und folgt einer Änderung aus einem anderen Fenster', async () => {
    const { wrapper, api } = await group({ disabledPlugins: ['system-monitor'] })
    expect(row(wrapper).get<HTMLInputElement>('input').element.checked).toBe(false)
    expect(row(wrapper).get('.state').text()).toBe('aus')
    api.emit('settings.changed', { key: 'disabledPlugins', value: [] })
    await flushPromises()
    expect(row(wrapper).get('.state').text()).toBe('an')
    wrapper.unmount()
  })

  it('Englisch aus dem Katalog; der Schalter nennt seinen Status (aria-describedby)', async () => {
    const { wrapper } = await group({ disabledPlugins: ['system-monitor'] }, 'en')
    expect(wrapper.get('h3').text()).toBe('Built in')
    expect(row(wrapper).get('.name').text()).toBe('System monitor')
    const state = row(wrapper).get('.state')
    expect(state.text()).toBe('off')
    expect(row(wrapper).get('input').attributes('aria-describedby')).toBe(state.attributes('id'))
    expect(wrapper.get('.fixed').text()).toContain('Always on')
    wrapper.unmount()
  })
})
