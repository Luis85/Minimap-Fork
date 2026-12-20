import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import InboxAlerts from '@src/renderer/src/components/agent-inbox/InboxAlerts.vue'
import { useInboxViewStore } from '@src/renderer/src/stores/inbox-view'
it('aktiviert Desktop-Hinweise ausdrücklich und übernimmt nur die gewählten Klassen', async () => {
  const updateView = vi.fn().mockResolvedValue(true)
  const { wrapper, pinia } = mountWithApp(InboxAlerts, { api: { inbox: { updateView } }, language: 'en' })
  const memory = useInboxViewStore(pinia)
  expect(wrapper.get<HTMLInputElement>('input[name=alerts]').element.disabled).toBe(true)
  // Geschrieben wird erst nach dem Laden des Gedächtnisses (app-rahmen/87).
  memory.ready = true
  await flushPromises()
  const [toggle, question] = wrapper.findAll<HTMLInputElement>('input')
  expect(wrapper.text()).toContain('Desktop notifications')
  expect(toggle!.element.checked).toBe(false)
  expect(question!.element.disabled).toBe(true)
  await toggle!.setValue(true)
  expect(question!.element.disabled).toBe(false)
  await question!.setValue(false)
  expect(memory.state.notices?.enabled).toBe(true)
  expect(memory.state.notices?.kinds).not.toContain('question')
  expect(updateView).toHaveBeenCalledTimes(2)
  expect(wrapper.find('[data-setting=alerts]').exists()).toBe(true)
  wrapper.unmount()
})
