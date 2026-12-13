import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import InboxReferencePicker from '@src/renderer/src/components/agent-inbox/InboxReferencePicker.vue'

it('hält die Referenzauswahl ohne CSS-Anker beim Verkleinern im sichtbaren Bereich', async () => {
  const { wrapper } = mountWithApp(InboxReferencePicker, { props: { inline: true, modelValue: [] } })
  const trigger = wrapper.get('button').element
  const panel = wrapper.get<HTMLElement>('[popover]')
  const width = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(720)
  vi.stubGlobal('CSS', { supports: () => false })
  vi.stubGlobal('innerHeight', 640)
  trigger.getBoundingClientRect = () => new DOMRect(30, 420, 480, 32)
  panel.element.getBoundingClientRect = () => new DOMRect(0, 0, 480, 280)
  try {
    await panel.trigger('toggle', { newState: 'open' })
    expect(panel.element.style.width).toBe('480px')
    expect(panel.element.style.top).toBe('136px')
    trigger.getBoundingClientRect = () => new DOMRect(12, 135, 300, 32)
    vi.stubGlobal('innerHeight', 360)
    window.dispatchEvent(new Event('resize'))
    expect(panel.element.style.width).toBe('300px')
    expect(panel.element.style.top).toBe('171px')
    expect(panel.element.style.maxHeight).toBe('185px')
    await panel.trigger('toggle', { newState: 'closed' })
    vi.stubGlobal('innerHeight', 640)
    window.dispatchEvent(new Event('resize'))
    expect(panel.element.style.maxHeight).toBe('185px')
  } finally {
    width.mockRestore()
    vi.unstubAllGlobals()
    wrapper.unmount()
  }
})
