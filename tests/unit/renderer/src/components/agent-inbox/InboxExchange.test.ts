import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import InboxExchange from '@src/renderer/src/components/agent-inbox/InboxExchange.vue'

it('importiert erst nach Konfliktvorschau und Bestätigung des geprüften Stands', async () => {
  const token = 'd'.repeat(64)
  const run = vi
    .fn()
    .mockResolvedValueOnce({ state: 'templates', items: [] })
    .mockResolvedValueOnce({ state: 'preview', title: 'Ältere Fassung', messages: 2, conflict: true, token })
    .mockResolvedValue({ state: 'done', id: 'test' })
  const { wrapper } = mountWithApp(InboxExchange, { api: { inboxExchange: { run } } })
  await flushPromises()
  await wrapper.get('select[data-exchange]').setValue('import')
  await wrapper.get('[data-exchange-path]').setValue('Review')
  await wrapper.get('[data-exchange-preview]').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('Ältere Fassung')
  expect(wrapper.text()).toContain('Kopie')
  expect(run).toHaveBeenLastCalledWith({ kind: 'import', path: 'Review' })
  await wrapper.get('[data-confirm-exchange]').trigger('click')
  await flushPromises()
  expect(run).toHaveBeenLastCalledWith({ kind: 'import', path: 'Review', token })
  wrapper.unmount()
})
