import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { settingDefaults, type SettingValues } from '@src/shared/settings'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import ProviderClaudeSafeMode from '@src/renderer/src/components/settings/ProviderClaudeSafeMode.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function row(values: Partial<SettingValues> = {}, language: 'de' | 'en' = 'de') {
  const result = mountWithApp(ProviderClaudeSafeMode, {
    language,
    api: { settings: { all: () => Promise.resolve({ ...settingDefaults(), ...values }) } }
  })
  mounted = result.wrapper
  useSettingsStore().follow()
  await flushPromises()
  return result
}

describe('Anbieter › Vorgaben: abgesicherter Modus von Claude Code (agenten-zugriff/11)', () => {
  it('ist aus, nennt die Folge in einem Satz und setzt claudeSafeMode sofort', async () => {
    const { wrapper, api } = await row()
    const root = wrapper.get('[data-setting=claude-safe-mode]')
    expect(root.text()).toContain('Claude Code im abgesicherten Modus starten')
    expect(root.get('.settings-row-note').text()).toBe(
      'Claude-Sessions in Minimap starten dann ohne MCP-Server, also ohne minimap: keine Ansicht, kein Blick.'
    )
    const box = wrapper.get<HTMLInputElement>('input[type=checkbox]')
    expect(box.element.checked).toBe(false)
    await box.setValue(true)
    expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'claudeSafeMode', value: true })
  })

  it('folgt der Einstellung und spricht Englisch', async () => {
    const { wrapper, api } = await row({ claudeSafeMode: true }, 'en')
    expect(wrapper.get<HTMLInputElement>('input[type=checkbox]').element.checked).toBe(true)
    expect(wrapper.text()).toContain('Start Claude Code in safe mode')
    expect(wrapper.get('.settings-row-note').text()).toBe(
      'Claude sessions in Minimap then start without MCP servers, so without minimap: no view, no glance.'
    )
    api.emit('settings.changed', { key: 'claudeSafeMode', value: false })
    await flushPromises()
    expect(wrapper.get<HTMLInputElement>('input[type=checkbox]').element.checked).toBe(false)
  })
})
