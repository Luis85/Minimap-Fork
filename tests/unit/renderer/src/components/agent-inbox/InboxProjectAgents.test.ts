import { deferred } from '@tests/support/deferred'
import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { minimapAgents, type AgentOverview } from '@src/shared/contract/minimap-agents'
import InboxDirectory from '@src/renderer/src/components/agent-inbox/InboxDirectory.vue'
import { useInboxStore } from '@src/renderer/src/stores/inbox'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'
import { message, snapshot } from '@tests/fakes/inbox-snapshot'

let mounted: VueWrapper | undefined
afterEach(() => mounted?.unmount())

async function directory(agents: AgentOverview[]) {
  const list = vi.fn().mockResolvedValue({ value: { trust: 'approval', grants: [] } })
  const { wrapper, pinia } = mountWithApp(InboxDirectory, { attach: true, api: { inboxAccess: { list } } })
  mounted = wrapper
  fakeApi().answer(minimapAgents.list, () => agents)
  const store = useInboxStore(pinia)
  store.follow()
  await flushPromises()
  return { wrapper, store }
}

const inactive = { status: 'inactive', brain: false } as const
it('zeigt Projektagenten ohne Empfänger, auch bei der Kennung des mitgelieferten Agenten', async () => {
  const { wrapper, store } = await directory([
    { ...inactive, project: 'folder', id: 'assistant', name: 'Forschung' },
    { ...inactive, project: 'file', id: 'layout', name: 'Layout' },
    { ...inactive, project: 'profile-invalid', id: 'form', name: 'form' },
    { ...inactive, project: 'duplicate', id: 'build', name: 'build' },
    { ...inactive, project: 'folder', id: 'plan', name: 'Planung', status: 'behavior-invalid' }
  ])
  expect(store.recipients).toEqual([])
  expect(wrapper.findAll('tbody tr')).toHaveLength(5)
  expect(wrapper.find('tbody button').exists()).toBe(false)
  expect(wrapper.findAll('tbody .state').map((item) => item.text())).toEqual([
    'Doppelt',
    'Profil fehlerhaft',
    'Nicht aktiviert',
    'Nicht aktiviert',
    'Verhalten fehlerhaft'
  ])
  await wrapper.get('input').setValue('assistant')
  expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  expect(wrapper.get('tbody').text()).toContain('Forschung')
  expect(wrapper.get('tbody').text()).toContain('Ordner')
  expect(wrapper.get('tbody').text()).not.toContain('Beantwortet Fragen')
})

it('lässt das Dateiprofil einmal bearbeitbar, sperrt eine doppelte Kennung auch bei älterem Inbox-Stand', async () => {
  const { wrapper, store } = await directory([
    { ...inactive, project: 'file', id: 'tester', name: 'tester' },
    { ...inactive, project: 'duplicate', id: 'architekt', name: 'architekt' }
  ])
  store.snapshot = snapshot([message(1)])
  await flushPromises()
  expect(wrapper.findAll('tbody tr')).toHaveLength(3)
  expect(wrapper.get('[data-state=duplicate]').element.closest('tr')?.querySelector('button')).toBeNull()
  await wrapper.get('input').setValue('tester')
  expect(wrapper.get('tbody').text()).toContain('Datei')
  expect(wrapper.get('tbody .state').text()).toBe('Nicht aktiviert')
  await wrapper.get('tbody button').trigger('click')
  await wrapper
    .findAll('.agent-detail button')
    .find((button) => button.text() === 'Bearbeiten')!
    .trigger('click')
  expect(wrapper.emitted('edit')).toEqual([['tester']])
})

it('liest nach dem Speichern den Ordner neu und behält bei später Antwort die neuere Diagnose', async () => {
  const { wrapper, store } = await directory([])
  const item: AgentOverview = { ...inactive, project: 'folder', id: 'tester', name: 'tester' }
  fakeApi().answer(minimapAgents.list, () => [item])
  store.snapshot = snapshot([message(1)])
  await flushPromises()
  await wrapper.get('input').setValue('tester')
  expect(wrapper.get('tbody').text()).toContain('Ordner')
  expect(wrapper.get('tbody button').text()).toContain('tester')
  const later = deferred<AgentOverview[]>()
  const asked = vi.fn(() => later.promise)
  fakeApi().answer(minimapAgents.list, asked)
  store.snapshot = { ...store.snapshot, profiles: [] }
  await flushPromises()
  expect(asked).toHaveBeenCalledOnce()
  fakeApi().emit('minimapAgents.changed', [{ ...item, project: 'duplicate' }])
  later.resolve([item])
  await flushPromises()
  expect(wrapper.get('tbody .state').text()).toBe('Doppelt')
  expect(wrapper.find('tbody button').exists()).toBe(false)
})

it('übernimmt im offenen Verzeichnis den Wechsel zum Ordner und einen Baumfehler auch bei gleichem Profil', async () => {
  const item: AgentOverview = { ...inactive, id: 'tester', name: 'tester', project: 'file' }
  const { wrapper, store } = await directory([item])
  store.snapshot = snapshot([message(1)])
  await flushPromises()
  await wrapper.get('input').setValue('tester')
  expect(wrapper.get('tbody').text()).toContain('Datei')
  const change = async (agent: AgentOverview) => {
    fakeApi().answer(minimapAgents.list, () => [agent])
    store.snapshot = { ...store.snapshot, revision: store.snapshot.revision + 1 }
    await flushPromises()
  }
  await change({ ...item, project: 'folder' })
  expect(wrapper.get('tbody').text()).toContain('Ordner')
  await change({ ...item, project: 'folder', status: 'behavior-invalid' })
  expect(wrapper.get('tbody .state').text()).toBe('Verhalten fehlerhaft')
  expect(wrapper.find('tbody button').exists()).toBe(false)
})
