import { mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import RemoteDevices from '@src/renderer/src/components/sessions/RemoteDevices.vue'

afterEach(() => setLanguage('de'))

it('vergibt „Sessions starten“ getrennt vom Recht für Freigaben', async () => {
  const id = crypto.randomUUID()
  const phone = { id, name: 'iPhone', until: 0, control: true, start: false }
  const wrapper = mount(RemoteDevices, {
    props: { stock: { devices: [phone] }, pending: false, sharing: true }
  })
  const start = wrapper.findAll('label').find((label) => label.text() === 'Sessions starten erlauben')!
  expect(start.get('input').element.checked).toBe(false)
  await start.get('input').trigger('change')
  expect(wrapper.emitted('change')).toEqual([[{ device: id, start: true }]])
})

it('zeigt ein Recht erst als gegeben, wenn der Rechner es meldet', async () => {
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until: 0, control: false, start: false }
  const stock = { devices: [phone] }
  const wrapper = mount(RemoteDevices, { props: { stock, pending: false, sharing: true } })
  const control = wrapper.get<HTMLInputElement>('.device input')
  await control.setValue(true)
  expect(wrapper.emitted('change')).toEqual([[{ device: phone.id, control: true }]])
  expect(control.element.checked).toBe(false)
  await wrapper.setProps({ stock: { devices: [{ ...phone, control: true }] } })
  expect(control.element.checked).toBe(true)
})

it('nennt das Ablaufdatum in der Sprache der App', () => {
  const until = new Date(2027, 2, 25, 12).getTime()
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until, control: false, start: false }
  const stock = { devices: [phone] }
  const expiry = (language: 'de' | 'en') => {
    setLanguage(language)
    return mount(RemoteDevices, { props: { stock, pending: false, sharing: true } })
      .get('.device small')
      .text()
  }
  expect(expiry('de')).toBe('Gültig bis 25.3.2027')
  expect(expiry('en')).toContain('3/25/2027')
})
