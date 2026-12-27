import { flushPromises } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { deferred } from '@tests/support/deferred'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import RemoteDevices from '@src/renderer/src/components/sessions/RemoteDevices.vue'

afterEach(unmountLeftovers)
afterEach(() => setLanguage('de'))

it('vergibt „Sessions starten“ getrennt vom Recht für Freigaben', async () => {
  const id = crypto.randomUUID()
  const phone = { id, name: 'iPhone', until: 0, control: true, start: false }
  const { wrapper } = mountWithApp(RemoteDevices, {
    props: { stock: { devices: [phone] }, pending: false, sharing: true }
  })
  const start = wrapper.findAll('label').find((label) => label.text() === 'Sessions starten erlauben')!
  expect(start.get('input').element.checked).toBe(false)
  await start.get('input').trigger('change')
  expect(wrapper.emitted('change')).toEqual([[{ device: id, start: true }]])
})

it('zeigt ein Recht erst als gegeben, wenn der Rechner es meldet', async () => {
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until: 0, control: false, start: false }
  const stock = { devices: [phone] }
  const { wrapper } = mountWithApp(RemoteDevices, { props: { stock, pending: false, sharing: true } })
  const control = wrapper.get<HTMLInputElement>('.device input')
  await control.setValue(true)
  expect(wrapper.emitted('change')).toEqual([[{ device: phone.id, control: true }]])
  expect(control.element.checked).toBe(false)
  await wrapper.setProps({ stock: { devices: [{ ...phone, control: true }] } })
  expect(control.element.checked).toBe(true)
})

it('nennt das Ablaufdatum in der Sprache der App', () => {
  const until = new Date(2027, 2, 25, 12).getTime()
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until, control: false, start: false }
  const stock = { devices: [phone] }
  const expiry = (language: 'de' | 'en') => {
    return mountWithApp(RemoteDevices, { language, props: { stock, pending: false, sharing: true } })
      .wrapper.get('.device small')
      .text()
  }
  expect(expiry('de')).toBe('Gültig bis 25.3.2027')
  expect(expiry('en')).toContain('3/25/2027')
})

it('trennt je Gerät das letzte Lesen von der letzten Aktion, auch bei ausgeschalteter Freigabe', async () => {
  const phone = { id: crypto.randomUUID(), name: 'Telefon', until: 0, control: false, start: false }
  const tablet = { ...phone, id: crypto.randomUUID(), name: 'Tablet' }
  const seen = new Date(2027, 2, 25, 16, 20).getTime()
  const acted = new Date(2027, 2, 25, 9, 15).getTime()
  const deviceActivity = vi.fn(async ({ id }: { id: string }) => ({
    ok: true as const,
    value: id === phone.id ? { seen } : { seen, acted }
  }))
  const { wrapper } = mountWithApp(RemoteDevices, {
    props: { stock: { devices: [phone, tablet] }, pending: false, sharing: false },
    api: { native: { deviceActivity } }
  })
  await flushPromises()
  expect(deviceActivity).toHaveBeenCalledWith({ id: phone.id })
  expect(deviceActivity).toHaveBeenCalledWith({ id: tablet.id })
  const first = wrapper.get('.device:first-of-type dl')
  const second = wrapper.get('.device:last-of-type dl')
  expect(first.findAll('dt').map((label) => label.text())).toEqual(['Zuletzt gesehen', 'Letzte Aktion'])
  expect(first.get('dd').text()).toContain('25.03.2027, 16:20')
  expect(first.get('dd:last-child').text()).toBe('Noch nie')
  expect(second.get('dd:last-child').text()).toContain('25.03.2027, 09:15')
  setLanguage('en')
  await flushPromises()
  expect(first.get('dt').text()).toBe('Last seen')
  expect(first.get('dd').text()).toContain('Mar 25, 2027')
  expect(first.get('dd:last-child').text()).toBe('Never')
  expect(second.text()).toContain('Last action')
})

it('unterscheidet Lesefehler von fehlender Aktivität und aktualisiert im Minutentakt bis zum Entzug', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
  try {
    const phone = { id: crypto.randomUUID(), name: 'Telefon', until: 0, control: false, start: false }
    const deviceActivity = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ reason: 'unavailable' })
      .mockResolvedValue({ ok: true, value: {} })
    const { wrapper } = mountWithApp(RemoteDevices, {
      props: { stock: { devices: [phone] }, pending: false, sharing: true },
      api: { native: { deviceActivity } }
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Aktivität nicht verfügbar')
    await wrapper.setProps({ stock: { devices: [{ ...phone }] } })
    expect(deviceActivity).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(wrapper.text()).toContain('Aktivität nicht verfügbar')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(wrapper.findAll('dd').map((row) => row.text())).toEqual(['Noch nie', 'Noch nie'])
    await wrapper.setProps({ stock: { devices: [] } })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(deviceActivity).toHaveBeenCalledTimes(3)
  } finally {
    vi.useRealTimers()
  }
})

it('meldet beim Ausschalten einen Schreibfehler auch während einer offenen Abfrage', async () => {
  const phone = { id: crypto.randomUUID(), name: 'Telefon', until: 0, control: false, start: false }
  const first = deferred<{ ok: true; value: object }>()
  const deviceActivity = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce({ reason: 'write-failed' })
    .mockResolvedValue({ ok: true, value: {} })
  const { wrapper } = mountWithApp(RemoteDevices, {
    props: { stock: { devices: [phone] }, pending: false, sharing: true },
    api: { native: { deviceActivity } }
  })
  await wrapper.setProps({ sharing: false })
  expect(deviceActivity).toHaveBeenCalledOnce()
  first.resolve({ ok: true, value: {} })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe('Geräteaktivität konnte nicht gespeichert werden.')
  expect(wrapper.find('dl').exists()).toBe(false)
  await wrapper.setProps({ sharing: true })
  await flushPromises()
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.find('dl').exists()).toBe(true)
})
