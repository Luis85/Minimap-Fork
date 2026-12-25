import { describe, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import type { MinimapApi } from '@src/shared/contract'
import type { RemoteInfo, RemoteSettings } from '@src/shared/remote'
import RemoteControl from '@src/renderer/src/components/sessions/RemoteControl.vue'

it('startet erst nach dem Klick und meldet das Handy unabhängig vom Chat ab', async () => {
  const remote = vi.fn().mockResolvedValue({ reason: 'off' })
  const { wrapper } = mountWithApp(RemoteControl, { attach: true, api: { native: { remote } } })
  try {
    await flushPromises()
    await wrapper.get('[title="Remote Control"]').trigger('click')
    await flushPromises()
    expect(remote.mock.calls.every(([request]) => request.inspect)).toBe(true)
    remote.mockResolvedValueOnce({ url: 'https://example.test', code: '123456', remembered: false })
    await wrapper.get('.remote button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('123 456')
    await wrapper.get('.remote button').trigger('click')
    await flushPromises()
    expect(remote).toHaveBeenLastCalledWith({ enabled: false })
    expect(wrapper.text()).not.toContain('123 456')
  } finally {
    wrapper.unmount()
  }
})

describe('Entzug, der sich nicht speichern lässt', () => {
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until: 0, control: true, start: false }
  const sharing = (...devices: (typeof phone)[]): RemoteInfo => ({
    url: 'https://example.test',
    code: '',
    remembered: devices.length > 0,
    details: { devices, fingerprint: '', custom: false, firewall: 'unknown', checked: true }
  })
  const device = phone.id
  type Answer = Awaited<ReturnType<MinimapApi['native']['remote']>>
  /** Ein offener Dialog. `state` ist, was der Rechner meldet, `answers` seine Antworten auf Änderungen. */
  async function dialog() {
    const computer = { state: sharing(phone) as Answer, answers: [] as (Answer | Promise<Answer>)[] }
    const changes: unknown[] = []
    const remote = vi.fn(async ({ inspect, ...change }: RemoteSettings): Promise<Answer> => {
      if (inspect) return computer.state
      changes.push(change)
      return computer.answers.shift() ?? { reason: 'unavailable' }
    })
    const { wrapper } = mountWithApp(RemoteControl, { attach: true, api: { native: { remote } } })
    await flushPromises()
    await wrapper.get('[title="Remote Control"]').trigger('click')
    await flushPromises()
    const press = async (name: string) => {
      await wrapper
        .findAll('.remote button')
        .find((button) => button.text() === name)!
        .trigger('click')
      await flushPromises()
    }
    return { wrapper, computer, changes, press, names: () => wrapper.findAll('.remote button').map((b) => b.text()) }
  }

  it('sagt, dass das Gerät getrennt ist, zeigt den Stand ohne das Gerät und versucht es auf Klick erneut', async () => {
    const { wrapper, computer, changes, press, names } = await dialog()
    try {
      computer.answers = [{ reason: 'removal-unsaved' }, sharing()]
      computer.state = sharing()
      await press('Entfernen')
      expect(wrapper.get('[role="alert"]').text()).toBe(
        'Getrennt, aber nicht gespeichert: Der Entzug gilt nur bis zum Neustart von Minimap.'
      )
      expect(wrapper.text()).not.toContain('iPhone')
      expect(wrapper.text()).toContain('https://example.test')
      await press('Erneut versuchen')
      expect(changes).toEqual([
        { enabled: true, device },
        { enabled: true, device }
      ])
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
      expect(names()).not.toContain('Erneut versuchen')
    } finally {
      wrapper.unmount()
    }
  })

  it('nennt ein entzogenes Recht nicht „getrennt“', async () => {
    const { wrapper, computer } = await dialog()
    try {
      computer.answers = [{ reason: 'right-unsaved' }]
      computer.state = sharing({ ...phone, control: false })
      await wrapper.get('.device input').trigger('change')
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toBe(
        'Recht entzogen, aber nicht gespeichert: Der Entzug gilt nur bis zum Neustart von Minimap.'
      )
      expect(wrapper.get<HTMLInputElement>('.device input').element.checked).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('bietet den erneuten Versuch auch nach „Alle Geräte entfernen und beenden“ an, bis wieder eine Freigabe läuft', async () => {
    const { wrapper, computer, changes, press, names } = await dialog()
    try {
      computer.answers = [{ reason: 'removal-unsaved' }, { reason: 'removal-unsaved' }]
      computer.state = { reason: 'off' }
      await press('Alle Geräte entfernen und beenden')
      expect(names()).toContain('Remote Control aktivieren')
      await press('Erneut versuchen')
      expect(changes).toEqual([
        { enabled: false, forget: true },
        { enabled: false, forget: true }
      ])
      // Ein anderes Fenster beginnt wieder; der Versuch entfernte sonst dessen neue Geräte.
      computer.state = sharing(phone)
      window.dispatchEvent(new Event('focus'))
      await flushPromises()
      expect(names()).not.toContain('Erneut versuchen')
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })

  it('nennt ein gescheitertes Erteilen nicht Entzug und bietet dafür keinen erneuten Versuch an', async () => {
    const { wrapper, computer, names } = await dialog()
    try {
      computer.answers = [Promise.reject(Error('Datenträger voll'))]
      await wrapper.findAll('.device input')[1]!.trigger('change')
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toBe('Remote Control ist nicht verfügbar.')
      expect(names()).not.toContain('Erneut versuchen')
    } finally {
      wrapper.unmount()
    }
  })
})
