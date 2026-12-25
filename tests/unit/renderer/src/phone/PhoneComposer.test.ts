import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import PhoneComposer from '@src/renderer/src/phone/docks/PhoneComposer.vue'

const composer = (props: Partial<InstanceType<typeof PhoneComposer>['$props']> = {}) =>
  mount(PhoneComposer, {
    props: { label: 'Nachricht', placeholder: 'Nachricht', ready: true, modelValue: 'Weiter', ...props }
  })
const send = 'button[aria-label="Senden"]'

it('sendet mit dem Knopf, nicht solange nichts bereit oder etwas unterwegs ist', async () => {
  const view = composer()
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toHaveLength(1)
  await view.setProps({ locked: true })
  await view.get('form').trigger('submit')
  expect(view.get('textarea').attributes('readonly')).toBeDefined()
  await view.setProps({ locked: false, ready: false })
  await view.get('form').trigger('submit')
  expect(view.emitted('send')).toHaveLength(1)
  expect(view.get(send).attributes('disabled')).toBeDefined()
})

it('unterbricht einen Lauf neben „Senden“, ohne Text an dessen Stelle', async () => {
  const now = vi.spyOn(performance, 'now').mockReturnValue(0)
  const view = composer({ interruptible: true, modelValue: 'Weiter' })
  now.mockReturnValue(GUARD_MS)
  await view.get('[aria-label="Unterbrechen"]').trigger('click')
  expect(view.emitted('interrupt')).toHaveLength(1)
  expect(view.find(send).exists()).toBe(true)
  await view.setProps({ modelValue: '' })
  expect(view.find(send).exists()).toBe(false)
  now.mockRestore()
})

it('nennt die Länge erst kurz vor der Grenze des Rechners', async () => {
  const view = composer()
  expect(view.text()).toBe('')
  await view.setProps({ modelValue: 'x'.repeat(3900) })
  expect(view.text()).toBe('3.900 / 4.000')
})

it('lässt die Eingabetaste eine neue Zeile beginnen', async () => {
  const view = composer()
  const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
  view.get('textarea').element.dispatchEvent(enter)
  expect([enter.defaultPrevented, view.emitted('send')]).toEqual([false, undefined])
})
