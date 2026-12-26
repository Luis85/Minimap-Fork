/**
 * Eine Ansicht nimmt eine andere auf (oberflaechen-architektur/22, Kriterium 3): nur über `ViewHost` und die Typ-ID.
 * Fokus gibt ihr nur die äußere; fällt sie aus, bleibt die äußere stehen. Esc: `ViewHost.escape.test.ts`.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type PropType } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import type { ViewPlace } from '@src/renderer/src/frame/view-contract'
import { unmountLeftovers } from '@tests/unit/mount'
import { loaderOf, mountRegion } from './ViewHost.testutil'

afterEach(() => {
  unmountLeftovers()
  vi.restoreAllMocks()
})

const placeProp = { type: Object as PropType<ViewPlace>, default: undefined }
/** Die äußere Ansicht kennt von der inneren nur die Typ-ID. */
const Outer = defineComponent({
  props: { place: placeProp },
  setup: (props) => () =>
    h('div', { class: 'outer' }, [
      h('span', { class: 'where' }, props.place?.region),
      h(ViewHost, { type: 'canvas.other', region: 'nested', active: props.place?.active ?? false })
    ])
})
const Inner = defineComponent({
  props: { place: placeProp },
  setup(props, { expose }) {
    expose({ focus: () => (document.querySelector<HTMLElement>('#inner')?.focus(), true) })
    return () => h('input', { id: 'inner', title: props.place?.region })
  }
})

describe('ViewHost: Ansicht in Ansicht', () => {
  it('zeigt beide; jede erfährt ihren Platz, und den Fokus bekommt die äußere', async () => {
    const { wrapper } = mountRegion({ page: { load: loaderOf(Outer) }, other: { load: loaderOf(Inner) } })
    await flushPromises()
    expect(wrapper.get('.where').text()).toBe('main')
    expect(wrapper.get('.outer #inner').attributes('title')).toBe('nested')
    expect(document.activeElement).toBe(wrapper.get('.view-shell').element)
  })

  it('wirft die innere, geht nur sie', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const broken = {
      render: () => {
        throw new Error('innen')
      }
    }
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(Outer) }, other: { load: loaderOf(broken) } })
    await flushPromises()
    expect(wrapper.find('.outer').exists()).toBe(true)
    expect(wrapper.get('.outer .view-shell').element.childElementCount).toBe(0)
    expect(events).toEqual([])
  })

  it('der Platz ist die Hülle der Region, wenn sie eine nennt, sonst das Element von ViewHost', async () => {
    const places: (ViewPlace | undefined)[] = []
    const Watching = defineComponent({
      props: { place: placeProp },
      setup: (props) => () => (places.push(props.place), h('p'))
    })
    const shell = document.createElement('section')
    const { wrapper, props } = mountRegion({ page: { load: loaderOf(Watching) } })
    await flushPromises()
    expect(places.at(-1)).toEqual({ region: 'main', active: true, shell: wrapper.get('.view-shell').element })
    Object.assign(props, { shell, active: false })
    await flushPromises()
    expect(places.at(-1)).toEqual({ region: 'main', active: false, shell })
  })
})
