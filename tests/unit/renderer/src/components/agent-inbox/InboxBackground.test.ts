import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import InboxBackground from '@src/renderer/src/components/agent-inbox/InboxBackground.vue'

it('zeigt den bestätigten Hintergrundstatus und schaltet nur mit ausdrücklicher Auswahl um', async () => {
  const background = vi.fn().mockResolvedValueOnce('off').mockResolvedValueOnce('on').mockResolvedValueOnce('off')
  const { wrapper } = mountWithApp(InboxBackground, { api: { inbox: { background } } })
  await flushPromises()
  expect(background).toHaveBeenCalledWith({})
  const toggle = wrapper.get('input')
  expect(toggle.element.checked).toBe(false)
  await toggle.setValue(true)
  await flushPromises()
  expect(background).toHaveBeenLastCalledWith({ enabled: true })
  expect(toggle.element.checked).toBe(true)
  await toggle.setValue(false)
  await flushPromises()
  expect(background).toHaveBeenLastCalledWith({ enabled: false })
  expect(toggle.element.checked).toBe(false)
  wrapper.unmount()
})

it('kennzeichnet den fehlenden Systemstatus, statt eine aktive Freigabe anzunehmen', async () => {
  const background = vi.fn().mockResolvedValue('unavailable')
  const { wrapper } = mountWithApp(InboxBackground, { api: { inbox: { background } } })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('Systemstatus')
  expect(wrapper.get('input').element.checked).toBe(false)
  wrapper.unmount()
})
