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
  expect(first.findAll('dt').map((label) => label.text())).toEqual(['Zuletzt gesehen', 'Letzte erfolgreiche Aktion'])
  expect(first.get('dd').text()).toContain('25.03.2027, 16:20')
  expect(first.get('dd:last-child').text()).toBe('Noch nie')
  expect(second.get('dd:last-child').text()).toContain('25.03.2027, 09:15')
  setLanguage('en')
  await flushPromises()
  expect(first.get('dt').text()).toBe('Last seen')
  expect(first.get('dd').text()).toContain('Mar 25, 2027')
  expect(first.get('dd:last-child').text()).toBe('Never')
  expect(second.text()).toContain('Last successful action')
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
    .mockResolvedValueOnce({ ok: true, value: { unavailable: true } })
    .mockResolvedValue({ ok: true, value: {} })
  const { wrapper } = mountWithApp(RemoteDevices, {
    props: { stock: { devices: [phone] }, pending: false, sharing: true },
    api: { native: { deviceActivity } }
  })
  await wrapper.setProps({ sharing: false })
  expect(deviceActivity).toHaveBeenCalledOnce()
  first.resolve({ ok: true, value: {} })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe(
    'Derzeit wird nichts protokolliert. Aufträge sind weiterhin möglich.'
  )
  expect(wrapper.find('dl').exists()).toBe(false)
  await wrapper.setProps({ sharing: true })
  await flushPromises()
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.find('dl').exists()).toBe(true)
})

it('zeigt den Verlauf je Gerät aufklappbar, mit Zeitpunkt, Session, Ergebnis und Anzahl trotz Schreibfehler', async () => {
  const phone = { id: crypto.randomUUID(), name: 'Telefon', until: 0, control: false, start: false }
  const tablet = { ...phone, id: crypto.randomUUID(), name: 'Tablet' }
  const at = new Date(2027, 2, 25, 16, 20, 6)
  const session = crypto.randomUUID()
  const actions = [
    { operation: 'sessions.send', result: 'expired', session },
    { operation: 'sessions.start', result: 'rate-limited', session: null, count: 3 },
    { operation: 'remote.input', result: 'ok', session },
    { operation: 'sessions.steer', result: 'operation-failed', session },
    { operation: 'sessions.answer', result: 'no-access', session: null, count: 2, multipleSessions: true },
    { operation: 'sessions.interrupt', result: 'ok', session }
  ].map((action, index) => ({ ...action, at: at.getTime() - index * 1000 }))
  const deviceActivity = vi.fn().mockImplementation(async ({ id }: { id: string }) => ({
    ok: true,
    value: id === phone.id ? { unavailable: true, actions, seen: at.getTime() } : { actions: [] }
  }))
  const { wrapper } = mountWithApp(RemoteDevices, {
    attach: true,
    props: { stock: { devices: [phone, tablet] }, pending: false, sharing: false },
    api: { native: { deviceActivity } }
  })
  await flushPromises()
  expect(wrapper.findAll('details')).toHaveLength(1)
  expect(wrapper.get('.device:first-of-type dd:last-child').text()).toBe('Aktivität nicht verfügbar')
  expect(wrapper.get('[role="alert"]').text()).toContain('Aufträge sind weiterhin möglich')
  const details = wrapper.get<HTMLDetailsElement>('details')
  const summary = details.get<HTMLElement>('summary')
  expect(summary.text()).toContain('Letzte Aktionen (6)')
  expect(summary.text()).toContain(phone.id.slice(0, 6))
  expect(details.element.open).toBe(false)
  summary.element.focus()
  expect(document.activeElement).toBe(summary.element)
  summary.element.click()
  expect(details.element.open).toBe(true)
  const list = details.get<HTMLOListElement>('ol')
  list.element.focus()
  expect(document.activeElement).toBe(list.element)
  expect(list.element.tabIndex).toBe(0)
  const rows = details.findAll('li')
  expect(rows.map((item) => item.get('strong').text())).toEqual([
    'Auftrag senden',
    'Session starten',
    'Terminaleingabe',
    'Auftrag lenken',
    'Anfrage beantworten',
    'Lauf unterbrechen'
  ])
  expect(rows[0]!.get('time').attributes('datetime')).toBe(at.toISOString())
  expect(rows[0]!.get('time').text()).toContain('16:20:06')
  expect(rows[0]!.get('code').text()).toBe(session)
  expect(rows[0]!.text()).toContain('Verfallen')
  expect(rows[1]!.text()).toContain('Abgewiesen')
  expect(rows[1]!.text()).toContain('Ohne Session')
  expect(rows[1]!.text()).toContain('3-mal')
  expect(rows[2]!.text()).toContain('Ausgeführt')
  expect(rows[3]!.text()).toContain('Fehlgeschlagen')
  expect(rows[3]!.text()).toContain(session)
  expect(rows[4]!.text()).toContain('Mehrere Sessions')
  setLanguage('en')
  await flushPromises()
  expect(details.element.open).toBe(true)
  expect(summary.text()).toContain('Recent actions')
  expect(rows[0]!.text()).toContain('Expired')
  expect(rows[1]!.text()).toContain('3 times')
  expect(rows[4]!.text()).toContain('Multiple sessions')
  expect(wrapper.get('[role="alert"]').text()).toContain('You can still send prompts')
})

it('nennt Chats, in denen eine Erlaubnis noch gilt, und nimmt sie zurück', async () => {
  const left = [
    { session: 'eins', title: 'Export bauen', project: 'minimap', device: 'iPhone' },
    { session: 'zwei', title: 'Aufräumen', project: 'minimap' }
  ]
  const { wrapper } = mountWithApp(RemoteDevices, { props: { stock: { left }, pending: false, sharing: false } })
  const section = wrapper.get('section')
  expect(section.text()).toContain('minimap · iPhone')
  expect(section.text()).toContain('minimap · Entferntes Gerät')
  await section.get('[aria-label="Erlaubnisse zurücknehmen: Aufräumen"]').trigger('click')
  expect(wrapper.emitted('change')).toEqual([[{ takeBack: 'zwei' }]])
})
