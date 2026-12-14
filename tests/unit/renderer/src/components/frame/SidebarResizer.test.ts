import { describe, expect, it, vi } from 'vitest'
import SidebarResizer from '@src/renderer/src/components/frame/SidebarResizer.vue'
import { mountWithApp } from '@tests/unit/mount'

describe('SidebarResizer', () => {
  it('ändert die Breite über Pfeiltasten und setzt sie mit Enter zurück', async () => {
    const save = vi.fn()
    const saveSoon = vi.fn()
    const preview = vi.fn()
    const { wrapper } = mountWithApp(SidebarResizer, {
      props: {
        right: true,
        label: 'Breite',
        title: 'Breite ändern',
        valueText: (px: number) => `${px} px`,
        panel: {
          shown: 320,
          width: 320,
          max: 520,
          min: 240,
          reset: 340,
          id: 'environment-git-bar',
          preview,
          save,
          saveSoon
        }
      }
    })
    const handle = wrapper.get('[role="separator"]')

    await handle.trigger('keydown', { key: 'ArrowLeft' })
    expect(saveSoon).toHaveBeenCalledTimes(1)

    await handle.trigger('keydown', { key: 'Enter' })
    expect(save).toHaveBeenCalledWith(340)

    await handle.trigger('keydown', { key: 'a' })
    expect(save).toHaveBeenCalledTimes(1)
    expect(saveSoon).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
