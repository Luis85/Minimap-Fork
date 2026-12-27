/** Ein unlesbares Register von Erteilungen steht im Fenster als Wort (E136, app-rahmen/143). */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import InboxCommunicationSettings from '@src/renderer/src/components/agent-inbox/InboxCommunicationSettings.vue'
import { mountWithApp } from '@tests/unit/mount'

it('Zugriffe der Inbox', async () => {
  const list = vi.fn().mockResolvedValue({ reason: 'unavailable' })
  const { wrapper } = mountWithApp(InboxCommunicationSettings, { api: { inboxAccess: { list } } })
  await flushPromises()
  expect(wrapper.findAll('[role=alert]').map((alert) => alert.text())).toContain(
    'Freigaben konnten nicht geladen oder geändert werden.'
  )
  expect(wrapper.find('[data-decision]').exists()).toBe(false)
  wrapper.unmount()
})
