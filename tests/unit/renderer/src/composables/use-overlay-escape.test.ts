/** Esc für aufgenommene Ansichten (`useViewEscape`, oberflaechen-architektur/22), ohne `ViewHost`. */
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useViewEscape } from '@src/renderer/src/composables/use-overlay-escape'

beforeEach(() => setActivePinia(createPinia()))

describe('useViewEscape', () => {
  it('meldet eine abgebaute innere Ansicht ab: Die äußere fragt sie nicht mehr', async () => {
    const asked: string[] = []
    const inside = ref(true)
    const place = (name: string, inner?: () => ReturnType<typeof h> | undefined) =>
      defineComponent({
        setup() {
          useViewEscape(
            () => (asked.push(name), true),
            () => false
          )
          return () => h('div', [inner?.()])
        }
      })
    const Inner = place('innen')
    const wrapper = mount(place('außen', () => (inside.value ? h(Inner) : undefined)))
    const press = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    press()
    expect(asked).toEqual(['außen', 'innen'])
    inside.value = false
    await nextTick()
    press()
    expect(asked).toEqual(['außen', 'innen', 'außen'])
    wrapper.unmount()
  })
})
