import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SettingsNumber from '@src/renderer/src/components/settings/SettingsNumber.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

function number(modelValue = 5) {
  const result = mountWithApp(SettingsNumber, {
    props: { label: 'Turns gleichzeitig', setting: 'limit-turns', modelValue, min: 1, max: 32 },
    attach: true
  })
  mounted = result.wrapper
  return result.wrapper
}

describe('SettingsNumber: ungültige Zahlen als Wort (app-rahmen/84; Critique Runde 2, F3)', () => {
  it('ein gültiger Wert gilt beim Verlassen des Feldes', async () => {
    const wrapper = number()
    const field = wrapper.get<HTMLInputElement>('input[name=limit-turns]')
    expect(field.attributes('min')).toBe('1')
    expect(field.attributes('max')).toBe('32')
    // `setValue` löst wie der Browser beim Verlassen auch `change` aus.
    await field.setValue('8')
    expect(wrapper.emitted('update:modelValue')).toEqual([[8]])
    expect(field.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('.state.error').exists()).toBe(false)
  })

  it('ein ungültiger trägt aria-invalid, die Zeile nennt den Bereich als Wort, geschrieben wird nichts', async () => {
    const wrapper = number()
    const field = wrapper.get<HTMLInputElement>('input[name=limit-turns]')
    for (const text of ['40', '0', '']) {
      await field.setValue(text)
      await field.trigger('change')
      expect(field.attributes('aria-invalid')).toBe('true')
      expect(wrapper.get('.state.error').text()).toBe('1 bis 32')
    }
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('wird er wieder gültig oder kommt ein Wert von außen, verschwindet die Markierung', async () => {
    const wrapper = number()
    const field = wrapper.get<HTMLInputElement>('input[name=limit-turns]')
    await field.setValue('99')
    await field.trigger('change')
    await wrapper.setProps({ modelValue: 6 })
    expect(field.element.value).toBe('6')
    expect(field.attributes('aria-invalid')).toBeUndefined()
    await field.setValue('99')
    await field.trigger('keydown', { key: 'Enter' })
    expect(field.attributes('aria-invalid')).toBe('true')
    await field.setValue('7')
    expect(field.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toEqual([[7]])
  })
})
