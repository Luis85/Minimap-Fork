import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { targets } from '@src/shared/provider-settings'
import { providerTarget } from '@src/shared/sessions/provider-offer'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import SessionPreferences from '@src/renderer/src/components/dialogs/SessionPreferences.vue'
const initial = {
  primary: targets.background,
  folder: null,
  last: null,
  policy: null,
  file: null,
  remember: false,
  direct: false,
  disabled: []
}
const extra = parse(providerTarget, { instanceId: 'extra', kind: 'terminal' })
async function setup(policy: { trusted: boolean } | null = null) {
  const savePreferences = vi.fn(async () => ({ value: initial }))
  const executable = vi.fn(async () => ({ value: '/usr/bin/codex' }))
  const mounted = mountWithApp(SessionPreferences, {
    attach: true,
    api: {
      providers: {
        preferences: async () => ({ value: { ...initial, policy } }),
        targets: async () => [...Object.values(targets), extra],
        savePreferences,
        executable
      }
    }
  })
  await flushPromises()
  return { ...mounted, savePreferences, executable }
}
it('zeigt nicht gesetzte Rechte als erlaubt und bewahrt die geladene Fassung beim Speichern', async () => {
  const { wrapper, savePreferences } = await setup({ trusted: true })
  const options = wrapper.findAll<HTMLInputElement>('section:last-of-type .fields input')
  expect(options.map((item) => item.element.checked)).toEqual([true, false, true, true])
  await wrapper.get('button.save').trigger('click')
  await flushPromises()
  expect(savePreferences).toHaveBeenCalledWith(
    expect.objectContaining({
      policy: { trusted: true, autonomous: true, handoffs: true },
      expected: expect.objectContaining({ policy: { trusted: true } })
    })
  )
  wrapper.unmount()
})
it('zeigt weitere Ziele und lässt sich ohne Installation oder Anmeldung überspringen', async () => {
  const { wrapper, api, savePreferences } = await setup()
  expect(wrapper.text()).toContain('extra')
  await wrapper.get('button.skip').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
  expect(savePreferences).not.toHaveBeenCalled()
  expect(api.native.connection).not.toHaveBeenCalled()
  wrapper.unmount()
})
it('prüft den Programmpfad unabhängig von der Anmeldung und fordert eine Entscheidung beim Deaktivieren', async () => {
  const { wrapper, api, executable } = await setup()
  await wrapper.get('button.test-path').trigger('click')
  await flushPromises()
  expect(executable).toHaveBeenCalledWith('test')
  expect(api.native.signIn).not.toHaveBeenCalled()
  await wrapper.get('input.instance').setValue(false)
  await wrapper.get('button.save').trigger('click')
  expect(wrapper.text()).toContain('Nur neue Starts sperren')
  expect(api.providers.savePreferences).not.toHaveBeenCalled()
  wrapper.unmount()
})
it('lässt den globalen Standard-Anbieter wählen und speichert ihn über settings.set', async () => {
  const { wrapper, api, pinia } = await setup()
  const settings = useSettingsStore(pinia)
  const select = wrapper.get<HTMLSelectElement>('select')
  const option = Array.from(select.element.options).find((item) => item.textContent?.includes('Gemini'))
  expect(option).toBeDefined()
  select.element.selectedIndex = option!.index
  await select.trigger('change')
  await wrapper.get('button.save').trigger('click')
  await flushPromises()
  expect(settings.values.defaultProvider).toBe('gemini')
  expect(api.settings.set).toHaveBeenCalledWith({ key: 'defaultProvider', value: 'gemini' })
  wrapper.unmount()
})
