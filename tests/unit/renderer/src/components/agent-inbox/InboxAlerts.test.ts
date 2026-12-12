import { it, expect, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import InboxAlerts from '@src/renderer/src/components/agent-inbox/InboxAlerts.vue'
import { useInboxViewStore } from '@src/renderer/src/stores/inbox-view'
it('aktiviert Desktop-Hinweise ausdrücklich und übernimmt nur die gewählten Klassen', async () => {
  const updateView = vi.fn().mockResolvedValue(true)
  const { wrapper, pinia } = mountWithApp(InboxAlerts, { api: { inbox: { updateView } }, language: 'en' })
  const [toggle, question] = wrapper.findAll<HTMLInputElement>('input')
  expect(wrapper.text()).toContain('Desktop notifications')
  expect(toggle!.element.checked).toBe(false)
  expect(question!.element.disabled).toBe(true)
  await toggle!.setValue(true)
  expect(question!.element.disabled).toBe(false)
  await question!.setValue(false)
  const memory = useInboxViewStore(pinia)
  expect(memory.state.notices?.enabled).toBe(true)
  expect(memory.state.notices?.kinds).not.toContain('question')
  expect(updateView).toHaveBeenCalledTimes(2)
  wrapper.unmount()
})
