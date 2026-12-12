import { it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import MarkdownSplit from '@src/renderer/src/components/preview/MarkdownSplit.vue'

it('ändert die Teilung mit der Tastatur, merkt das Verhältnis und halbiert es auf Doppelklick', async () => {
  const { wrapper, api } = mountWithApp(MarkdownSplit, { props: { split: true } })
  for (const button of wrapper.findAll('.split-tools button')) {
    expect(button.attributes('title')).toBeTruthy()
    expect(button.attributes('aria-label')).toBe(button.attributes('title'))
  }
  const handle = wrapper.get('[role=separator]')
  expect(handle.attributes('aria-valuenow')).toBe('50')
  await handle.trigger('keydown', { key: 'ArrowRight' })
  expect(handle.attributes('aria-valuenow')).toBe('55')
  expect(api.settings.set).toHaveBeenLastCalledWith({ key: 'markdownShare', value: 55 })
  await handle.trigger('dblclick')
  expect(handle.attributes('aria-valuenow')).toBe('50')
  await wrapper.get('.stack').trigger('click')
  expect(handle.attributes('aria-orientation')).toBe('horizontal')
  await handle.trigger('keydown', { key: 'ArrowUp' })
  expect(handle.attributes('aria-valuenow')).toBe('45')
  await wrapper.get('.swap').trigger('click')
  expect(handle.attributes('aria-valuenow')).toBe('55')
  await wrapper.get('.maximize-reader').trigger('click')
  expect(handle.attributes('style')).toContain('display: none')
  expect(wrapper.get('.maximize-reader').attributes('aria-label')).toContain('Teilung zeigen')
  await wrapper.get('.maximize-reader').trigger('click')
  expect(handle.attributes('style') ?? '').not.toContain('display: none')
  wrapper.unmount()
})
