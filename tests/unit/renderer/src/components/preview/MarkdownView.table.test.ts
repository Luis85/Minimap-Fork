import { it, expect } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import MarkdownView from '@src/renderer/src/components/preview/MarkdownView.vue'
import { renderMarkdownFile } from '@src/renderer/src/preview/markdown'

async function html(first: string) {
  return (await renderMarkdownFile('|Name|Wert|\n|---|---|\n|' + first + '|20|\n|A|2|\n|B|2|', 'de')).html
}
async function open() {
  const mounted = mountWithApp(MarkdownView, {
    props: { html: await html('Z'), context: { profile: 'file', path: 'docs/messung.md' } },
    stubs: { teleport: false },
    attach: true
  })
  await flushPromises()
  mounted.api.clipboard.writeText.mockResolvedValue({ ok: true })
  return mounted
}

it('sortiert numerisch und stabil, übernimmt neue Werte und setzt die ursprüngliche Reihenfolge zurück', async () => {
  const { wrapper, api } = await open()
  const first = () => wrapper.get('tbody td').text()
  expect(first()).toBe('Z')
  await wrapper.findAll('th')[1]!.trigger('keydown', { key: 'Enter' })
  expect(first()).toBe('A')
  await wrapper.setProps({ html: await html('Neu') })
  await flushPromises()
  expect(first()).toBe('A')
  await wrapper.get('.table-tools select').setValue('csv')
  await wrapper.get('.copy-table').trigger('click')
  expect(api.clipboard.writeText).toHaveBeenCalledWith('Name,Wert\r\nA,2\r\nB,2\r\nNeu,20')
  await wrapper.get('.table-reset').trigger('click')
  expect(first()).toBe('Neu')
  expect(api.preview.save).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('bewegt den Zellfokus per Pfeiltasten und kopiert nur den Zellwert', async () => {
  const { wrapper, api } = await open()
  const cells = wrapper.findAll('td')
  expect(cells[1]!.attributes('tabindex')).toBe('-1')
  cells[0]!.element.focus()
  await cells[0]!.trigger('keydown', { key: 'ArrowRight' })
  expect(document.activeElement).toBe(cells[1]!.element)
  await wrapper.get('.copy-cell').trigger('click')
  expect(api.clipboard.writeText).toHaveBeenCalledExactlyOnceWith('20')
  await wrapper.get('.table-large').trigger('click')
  await flushPromises()
  expect(wrapper.get('dialog table').text()).toContain('Z')
  wrapper.unmount()
})
