import { flushPromises } from '@vue/test-utils'
import { it, expect, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { studio } from '@src/shared/contract/studio'
import ModelInventory from '@src/renderer/src/components/studio/model/ModelInventory.vue'

const sample = JSON.stringify({
  providers: [{ id: 'claude', availability: 'registered' }],
  host: true,
  instances: [{ instance: 'a', kind: 'turn', owner: 'agent', state: 'ended' }],
  watchers: [
    { id: 1, owner: 'studio', hub: 5, started: 1, depth: 0, last: { kind: 'rescan', at: 10 } },
    { id: 2, owner: 'board', hub: 5, started: 2 },
    { id: 3, owner: 'alt', hub: 5, started: 2, ended: 4 }
  ]
})

it('zeigt zur Quelle nur aktive Verbraucher und vergisst Details bei Filterwechsel und Widerruf', async () => {
  const api = createFakeApi()
  let response = sample
  const save = vi.fn(() => '')
  api.answer(studio.model, save)
  api.answer(studio.inventory, () => response)
  const { wrapper } = mountWithApp(ModelInventory, { api, props: { environment: '/projekt' } })
  await flushPromises()
  expect(wrapper.text()).toContain('Erweiterungsdienst')
  await wrapper.get('select').setValue('watchers')
  expect(wrapper.text()).not.toContain('claude')
  await wrapper.get('.list button').trigger('click')
  expect(wrapper.get('article').text()).toContain('board')
  expect(wrapper.get('article').text()).not.toContain('alt')
  expect(wrapper.get('article').text()).toContain('Neu einlesen')
  const search = wrapper.get('input')
  await search.setValue('unbekannt')
  expect(wrapper.text()).toContain('Keine passenden Einträge')
  await search.setValue('')
  expect(wrapper.find('article').exists()).toBe(false)
  await wrapper.get('.list button').trigger('click')
  response = ''
  await wrapper.get('header button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('nicht freigegeben')
  expect(wrapper.find('article').exists()).toBe(false)
  expect(save).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('verwirft eine verspätete Antwort der vorherigen Umgebung', async () => {
  const api = createFakeApi()
  let deliver!: (snapshot: string) => void
  const old = new Promise<string>((resolve) => {
    deliver = resolve
  })
  api.studio.inventory.mockReturnValueOnce(old).mockResolvedValueOnce('kein JSON')
  const { wrapper } = mountWithApp(ModelInventory, { api, language: 'en', props: { environment: '/a' } })
  await wrapper.setProps({ environment: '/b' })
  await flushPromises()
  deliver(sample)
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('Could not read')
  expect(wrapper.text()).not.toContain('claude')
  wrapper.unmount()
})

it('fragt im Beispiel keine Laufzeit ab', async () => {
  const api = createFakeApi()
  const { wrapper } = mountWithApp(ModelInventory, { api, props: {} })
  await flushPromises()
  expect(wrapper.text()).toContain('Öffne ein Projekt')
  expect(api.studio.inventory).not.toHaveBeenCalled()
  wrapper.unmount()
})
