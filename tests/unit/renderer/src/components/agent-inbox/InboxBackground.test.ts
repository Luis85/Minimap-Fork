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

it('eine Zeile „Weiter ausführen, wenn der Ordner geschlossen ist“, ohne Satz darunter (app-rahmen/87)', async () => {
  const background = vi.fn().mockResolvedValue('off')
  const { wrapper } = mountWithApp(InboxBackground, { api: { inbox: { background } } })
  await flushPromises()
  const row = wrapper.get('[data-setting=background]')
  expect(row.text()).toBe('Weiter ausführen, wenn der Ordner geschlossen ist')
  expect(wrapper.find('p').exists()).toBe(false)
  wrapper.unmount()
})

it('fehlt der Systemstatus, steht „Nicht verfügbar“ als Wort und der Haken ist gesperrt', async () => {
  const background = vi.fn().mockResolvedValue('unavailable')
  const { wrapper } = mountWithApp(InboxBackground, { api: { inbox: { background } } })
  await flushPromises()
  expect(wrapper.get('.state').text()).toBe('Nicht verfügbar')
  expect(wrapper.get('input').element.checked).toBe(false)
  expect(wrapper.get('input').element.disabled).toBe(true)
  wrapper.unmount()
})

it('bricht die Statusänderung ab, steht „Nicht verfügbar“ da und der Haken ist gesperrt', async () => {
  const background = vi.fn().mockResolvedValueOnce('off').mockResolvedValueOnce('on').mockRejectedValueOnce(new Error())
  const { wrapper } = mountWithApp(InboxBackground, { api: { inbox: { background } } })
  await flushPromises()
  const input = wrapper.get('input')
  expect(background.mock.calls).toEqual([[{}]])
  expect(input.element.checked).toBe(false)
  await input.setValue(true)
  await flushPromises()
  expect(background).toHaveBeenLastCalledWith({ enabled: true })
  expect(input.element.checked).toBe(true)
  await input.setValue(false)
  await flushPromises()
  expect(background).toHaveBeenLastCalledWith({ enabled: false })
  expect(wrapper.get('.state').text()).toBe('Nicht verfügbar')
  expect(input.element.disabled).toBe(true)
  wrapper.unmount()
})
