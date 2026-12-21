import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import RuleEditor from '@src/renderer/src/components/studio/model/RuleEditor.vue'

it('bearbeitet mit den Listenfeldern, nimmt eine Trennung zurück und lädt die gespeicherte Gruppe', async () => {
  const wrapper = mount(RuleEditor, {
    props: { minimumGap: 30 },
    global: { stubs: { RuleSurface: true } },
    attachTo: document.body
  })
  const button = (name: string) => wrapper.findAll('button').find((b) => b.text() === name)!
  await button('Liste').trigger('click')
  const picker = wrapper.get('select[size]')
  expect(picker.element).toBe(document.activeElement)
  await button('Neue Prüfung').trigger('click')
  expect(wrapper.text()).toContain('Zielverweis')
  await button('Trennen').trigger('click')
  expect(wrapper.text()).toContain('Alle Bausteine')
  await button('Rückgängig').trigger('click')
  for (const checkbox of wrapper.findAll('details input[type=checkbox]')) await checkbox.setValue(true)
  await wrapper.get('details input[maxlength]').setValue('Gruppe')
  await button('Gruppe speichern').trigger('click')
  expect(wrapper.emitted('groups')).toHaveLength(1)
  await button('Markierungen').trigger('click')
  await button('Ausprobieren').trigger('click')
  expect(wrapper.text()).toContain('Zugeordnet')
  await button('Öffnen').trigger('click')
  expect(wrapper.text()).toContain('Zielverweis')
  await button('Ausprobieren').trigger('click')
  expect(wrapper.text()).toContain('Unvollständig')
  wrapper.unmount()
})
