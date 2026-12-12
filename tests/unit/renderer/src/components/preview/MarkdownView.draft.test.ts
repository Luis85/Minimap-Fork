import { it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import MarkdownView from '@src/renderer/src/components/preview/MarkdownView.vue'

it('behält offene Abschnitte und die markierte Zeile neben einer Änderung', async () => {
  const context = { profile: 'file' as const, path: 'plan.md' }
  const make = (body: string) =>
    '<details><summary>Titel</summary>Text</details><p data-source-block="0">Markierung</p><p data-source-block="1">' +
    body +
    '</p>'
  const { wrapper } = mountWithApp(MarkdownView, { props: { html: make('alt'), context }, attach: true })
  const details = wrapper.get('details').element
  details.open = true
  const paragraph = wrapper.get('p').element
  const selection = window.getSelection()!
  selection.setBaseAndExtent(paragraph.firstChild!, 0, paragraph.firstChild!, 3)
  await wrapper.setProps({ html: make('neu') })
  expect(wrapper.get('details').element.open).toBe(true)
  expect(wrapper.get('p').element).toBe(paragraph)
  expect(selection.toString()).toBe('Mar')
  expect(wrapper.text()).toContain('neu')
  wrapper.unmount()
})
