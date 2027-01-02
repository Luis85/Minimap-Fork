/** Wo der Fokus im Dialog von Remote Control bleibt, während der Rechner arbeitet und wenn sich der Dialog ändert. */
import { describe, it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import type { MinimapApi } from '@src/shared/contract'
import type { RemoteInfo, RemoteSettings } from '@src/shared/remote/settings'
import RemoteControl from '@src/renderer/src/components/sessions/RemoteControl.vue'

describe('Fokus im Dialog', () => {
  const details = { fingerprint: '', custom: false, firewall: 'unknown', checked: true } as const
  const phone = { id: crypto.randomUUID(), name: 'iPhone', until: 0, control: false, start: false }
  const sharing = (...devices: (typeof phone)[]): RemoteInfo => ({
    url: 'https://example.test',
    code: '',
    remembered: devices.length > 0,
    by: ['app'],
    devices,
    details
  })

  /** Ein offener Dialog, dessen nächste Änderung erst mit `answer` beantwortet wird. */
  async function waiting(state: RemoteInfo | { reason: 'off' }) {
    type Answer = Awaited<ReturnType<MinimapApi['native']['remote']>>
    let resolve!: (reply: Answer) => void
    const promise = new Promise<Answer>((settle) => (resolve = settle))
    const remote = vi.fn(async ({ inspect }: RemoteSettings) => (inspect ? state : promise))
    const { wrapper } = mountWithApp(RemoteControl, { attach: true, api: { native: { remote } } })
    await flushPromises()
    await wrapper.get('[title="Remote Control"]').trigger('click')
    await flushPromises()
    const button = (name: string) => wrapper.findAll('.remote button').find((one) => one.text() === name)!
    const changes = () => remote.mock.calls.filter(([request]) => !request.inspect).length
    const answer = async (reply: Answer) => {
      resolve(reply)
      await flushPromises()
    }
    return { wrapper, button, changes, answer }
  }

  it('bleibt auf dem Knopf, während der Rechner arbeitet und danach; ein zweiter Klick zählt nicht', async () => {
    const { wrapper, button, changes, answer } = await waiting({ reason: 'off' })
    try {
      const enable = button('Remote Control aktivieren')
      const element = enable.element as HTMLButtonElement
      element.focus()
      await enable.trigger('click')
      // Ein Browser nimmt einem Element mit `disabled` den Fokus, happy-dom nicht.
      expect(element.disabled).toBe(false)
      expect(element.getAttribute('aria-disabled')).toBe('true')
      await enable.trigger('click')
      expect(changes()).toBe(1)
      await answer(sharing(phone))
      expect(document.activeElement).toBe(element)
      expect(element.hasAttribute('aria-disabled')).toBe(false)
      expect(wrapper.findAll('.remote :disabled')).toEqual([])
    } finally {
      wrapper.unmount()
    }
  })

  it('geht auf den Dialog, wenn es den Knopf nicht mehr gibt, und Esc schließt', async () => {
    const { wrapper, button, answer } = await waiting(sharing(phone))
    try {
      const remove = button('Entfernen')
      ;(remove.element as HTMLButtonElement).focus()
      await remove.trigger('click')
      expect((remove.element as HTMLButtonElement).disabled).toBe(false)
      await answer(sharing())
      const panel = wrapper.get('.remote').element
      expect(document.activeElement).toBe(panel)
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await flushPromises()
      expect(wrapper.find('.remote').exists()).toBe(false)
      expect(document.activeElement).toBe(wrapper.get('[title="Remote Control"]').element)
    } finally {
      wrapper.unmount()
    }
  })

  it('geht nach „Schließen“ auf den Knopf in der Titelleiste', async () => {
    const { wrapper, button } = await waiting({ reason: 'off' })
    try {
      const close = button('Schließen')
      ;(close.element as HTMLButtonElement).focus()
      await close.trigger('click')
      expect(document.activeElement).toBe(wrapper.get('[title="Remote Control"]').element)
    } finally {
      wrapper.unmount()
    }
  })

  it('bleibt, wo der Nutzer ihn inzwischen hingesetzt hat', async () => {
    const { wrapper, button, answer } = await waiting(sharing(phone))
    try {
      await button('Entfernen').trigger('click')
      const close = button('Schließen').element as HTMLButtonElement
      close.focus()
      await answer(sharing())
      expect(document.activeElement).toBe(close)
    } finally {
      wrapper.unmount()
    }
  })
})
