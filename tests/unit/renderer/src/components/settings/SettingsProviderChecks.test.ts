import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { messagesFor } from '@src/shared/i18n'
import { targets, type ProviderPreferences } from '@src/shared/provider-settings'
import SettingsProviderChecks from '@src/renderer/src/components/settings/SettingsProviderChecks.vue'

const stored: ProviderPreferences = {
  primary: targets.background,
  folder: null,
  last: null,
  policy: null,
  file: null,
  remember: false,
  direct: true,
  disabled: []
}

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

async function setup(language: 'de' | 'en' = 'de', load = async () => ({ value: stored })) {
  const mounted = mountWithApp(SettingsProviderChecks, {
    attach: true,
    language,
    api: { providers: { preferences: vi.fn(load), targets: async () => Object.values(targets) } }
  })
  unmount = () => mounted.wrapper.unmount()
  await flushPromises()
  return mounted
}

describe('Anbieter › Verbindungen und Diagnose (app-rahmen/86, Entscheidungen 8 und 9)', () => {
  it('zeigt CLI-Status, Programmpfad, Chat-Verbindungen und Diagnose, ohne beim Öffnen zu prüfen', async () => {
    const { wrapper, api } = await setup()
    expect(wrapper.get('.settings-checks').attributes('data-setting')).toBe('cli')
    expect(wrapper.findAll('summary').map((summary) => summary.text())).toEqual([
      'CLI-Status',
      'Programm für neue Codex-Terminals',
      'Installation in deiner Shell',
      'Codex · Chat',
      'Claude Code · Chat',
      'Lokale Diagnose'
    ])
    expect(wrapper.text()).toContain('Automatisch suchen')
    expect(wrapper.find('.row button').text()).toBe('Pfad prüfen')
    expect(api.native.connection).not.toHaveBeenCalled()
    expect(api.providers.savePreferences).not.toHaveBeenCalled()
  })

  it.each(['de', 'en'] as const)(
    'ohne erklärende Sätze (%s): nur Beschriftungen, Zustände und Aktionen',
    async (language) => {
      const { wrapper } = await setup(language)
      const words = messagesFor(language).providerSettings
      for (const details of wrapper.findAll('details')) details.element.open = true
      await wrapper.get('button.inspect').trigger('click')
      await flushPromises()
      await wrapper.get('button.preview').trigger('click')
      expect(wrapper.find('small:not(.cli-hint)').exists()).toBe(false)
      expect(wrapper.find('p:not([role])').exists()).toBe(false)
      expect(wrapper.text()).not.toContain(words.terminalLogin)
      expect(wrapper.text()).toContain(words.codexLogin)
    }
  )

  it('scheitert das Laden, stehen die Prüfungen trotzdem da', async () => {
    const { wrapper } = await setup('de', () => Promise.reject(new Error('weg')))
    expect(wrapper.find('button.inspect').exists()).toBe(true)
    expect(wrapper.find('[data-setting="cli"]').exists()).toBe(true)
  })
})
