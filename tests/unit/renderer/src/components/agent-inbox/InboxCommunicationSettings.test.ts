import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import InboxCommunicationSettings from '@src/renderer/src/components/agent-inbox/InboxCommunicationSettings.vue'
import { mountWithApp } from '@tests/unit/mount'

const generation = 'd6e0d0a6-c8ea-4bfd-a6f4-488471168ec9'
const previous = {
  actor: 'agent:builder',
  name: 'Build',
  provider: 'mailbox',
  role: 'manual',
  targets: ['agent:reviewer'],
  rights: ['read']
}
const requested = { ...previous, rights: ['read', 'send'] }
const grant = { generation, requested, previous, state: 'pending', client: 'MCP', persistent: false, canPersist: true }
const snapshot = { trust: 'approval', grants: [grant] }
describe('Kommunikation in der Inbox', () => {
  it('zeigt die bisherige und die beantragte Freigabe und sendet nur die Entscheidung zum geprüften Stand', async () => {
    const decide = vi.fn().mockResolvedValue({ value: { ...snapshot, grants: [] } })
    const { wrapper } = mountWithApp(InboxCommunicationSettings, {
      api: { inboxAccess: { list: vi.fn().mockResolvedValue({ value: snapshot }), decide } }
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Bisher')
    expect(wrapper.text()).toContain('Lesen')
    expect(wrapper.text()).toContain('Senden')
    await wrapper.get('button[data-decision="once"]').trigger('click')
    await flushPromises()
    expect(decide).toHaveBeenCalledWith({ kind: 'once', generation })
    expect(wrapper.find('[data-decision]').exists()).toBe(false)
    wrapper.unmount()
  })
  it('übergibt nur die einzeln ausgewählten Befugnisse', async () => {
    const decide = vi.fn().mockResolvedValue({ value: { ...snapshot, grants: [] } })
    const { wrapper } = mountWithApp(InboxCommunicationSettings, {
      api: { inboxAccess: { list: vi.fn().mockResolvedValue({ value: snapshot }), decide } }
    })
    await flushPromises()
    await wrapper.get('input[value="send"]').setValue(false)
    await wrapper.get('[data-decision="once"]').trigger('click')
    await flushPromises()
    expect(decide).toHaveBeenCalledWith({ kind: 'once', generation, rights: ['read'] })
    wrapper.unmount()
  })
  it('bietet ohne stabile Bindung keine dauerhafte Zustimmung an', async () => {
    const list = vi.fn().mockResolvedValue({ value: { ...snapshot, grants: [{ ...grant, canPersist: false }] } })
    const { wrapper } = mountWithApp(InboxCommunicationSettings, { language: 'en', api: { inboxAccess: { list } } })
    await flushPromises()
    expect(wrapper.text()).toContain('Allow once')
    expect(wrapper.find('[data-decision="always"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
