/**
 * Wann einer Ansicht ihr ganzes Bild fehlt (oberflaechen-architektur/22, 24): gemessen an dem, was im Platz steht, nicht
 * an der Form ihrer Wurzel. Und wenn Vue beim Einsetzen ihres Bildes wirft: Der Platz gibt sie auf und meldet es, statt
 * leer oder ohne Fokus und Esc weiterzumachen, und die Region um ihn zeichnet weiter.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  defineAsyncComponent,
  defineComponent,
  Fragment,
  h,
  ref,
  Suspense,
  type Component,
  type Ref,
  type VNode
} from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion, offerProbe } from './ViewHost.testutil'

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountLeftovers()
  vi.restoreAllMocks()
})

/** Wirft beim Zeichnen, solange `step` 1 ist. */
const partOf = (step: Ref<number>) =>
  defineComponent({
    setup: () => () => {
      if (step.value === 1) throw new Error('Teil')
      return h('b', { class: 'part' }, String(step.value))
    }
  })
/** Ein Wert, der wirft, wenn Vue ihn als Attribut einsetzt. */
const refusing = {
  toString: () => {
    throw new Error('Einsetzen')
  }
}

const Slotted = defineComponent({
  setup:
    (_props, { slots }) =>
    () =>
      slots['default']?.()
})
const viewOf = (render: () => VNode | (VNode | undefined)[]) => defineComponent({ setup: () => render })
const roots: [string, (part: Component, menu: Ref<boolean>) => Component][] = [
  [
    'einem Teil und zwei `v-if`',
    (part, menu) =>
      viewOf(() => [h(part), menu.value ? h('div', 'Menü') : undefined, menu.value ? h('div', 'Mehr') : undefined])
  ],
  ['einem Slot', (part) => viewOf(() => h(Slotted, () => h(part)))],
  ['einem Suspense', (part) => viewOf(() => h(Suspense, null, { default: () => h(part) }))],
  ['einem Fragment', (part) => viewOf(() => h(Fragment, [h(part)]))],
  ['einer Funktion', (part) => () => h(part)]
]

describe('ViewHost: das ganze Bild fehlt', () => {
  it.each(roots)('bei %s an der Wurzel fällt die Ansicht aus', async (_name, rootOf) => {
    const step = ref(0)
    const View = rootOf(partOf(step), ref(false))
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(View) } })
    await flushPromises()
    expect(wrapper.find('.part').exists()).toBe(true)
    step.value = 1
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.get('.view-shell').attributes('aria-label')).toBeUndefined()
  })

  it('auch wenn ihre Wurzel zu einem Teil wechselt, dessen Einsetzen wirft', async () => {
    const step = ref(0)
    const Refusing = defineComponent({ setup: () => () => h('i', { 'data-value': refusing }) })
    const View = defineComponent({ setup: () => () => (step.value === 1 ? h(Refusing) : h('b')) })
    const { events } = mountRegion({ page: { load: loaderOf(View) } })
    await flushPromises()
    step.value = 1
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
  })

  it('steht daneben noch etwas, bleibt sie', async () => {
    const step = ref(0)
    const View = roots[0]![1](partOf(step), ref(true))
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(View) } })
    await flushPromises()
    step.value = 1
    await flushPromises()
    expect(events).toEqual([])
    expect(wrapper.get('.view-shell').text()).toBe('MenüMehr')
  })

  it('zeigt der Platz nach dem Fehler im selben Flush schon eine andere Ansicht, gilt der Ausfall nicht für sie', async () => {
    const step = ref(0)
    const Leaving = defineComponent({
      setup: () => () => {
        if (step.value === 0) return h('p')
        mounted.props.type = 'canvas.other'
        throw new Error('Ansicht')
      }
    })
    const mounted = mountRegion({ page: { load: loaderOf(Leaving) }, other: heldLoader(Leaving) })
    await flushPromises()
    step.value = 1
    await flushPromises()
    expect(mounted.props.type).toBe('canvas.other')
    expect(mounted.events).toEqual([])
  })
})

describe('ViewHost: das Einsetzen wirft', () => {
  /** Ihr Attribut wirft, solange `bad` gilt; nennt eine Stelle für den Fokus und verbraucht Esc. */
  const inserting = (bad: (count: number | undefined) => boolean) =>
    defineComponent({
      props: { params: { type: Object, required: true } },
      setup(props, { expose }) {
        const own = ref<HTMLElement>()
        expose({ focus: () => (own.value?.focus(), true), escape: () => true })
        const count = () => (props.params as { count?: number }).count
        return () => h('button', { ref: own, id: 'own', 'data-value': bad(count()) ? refusing : count() })
      }
    })

  it('meldet den Ausfall; gute Angaben sind ein neuer Versuch und zeigen sie', async () => {
    const { wrapper, props, events } = mountRegion(
      { counted: { load: loaderOf(inserting((count) => count === 1)) } },
      { type: 'canvas.counted', params: { count: 1 } }
    )
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.get('.view-shell').element.childElementCount).toBe(0)
    props.params = { count: 2 }
    await flushPromises()
    expect(events.at(-1)).toEqual(['failed', undefined])
    expect(wrapper.get('#own').attributes('data-value')).toBe('2')
    expect(document.activeElement?.id).toBe('own')
  })

  it('kommen die guten Daten aus der Ansicht selbst, steht sie nicht ohne Fokus und Esc da', async () => {
    const bad = ref(true)
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(inserting(() => bad.value)) } }, {})
    await flushPromises()
    bad.value = false
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.find('#own').exists()).toBe(false)
  })

  it('bricht die Region nicht ab, ob die Ansicht neu dazukommt, wechselt oder schon steht', async () => {
    const load = loaderOf(inserting((count) => count === 1))
    // Der Code ist danach schon da: Die Ansicht stünde sonst im selben Durchgang wie die Region.
    mountRegion({ counted: { load } }, { type: 'canvas.counted', params: { count: 0 } })
    await flushPromises()
    const [step, type, failed] = [ref(0), ref<string>(), vi.fn()]
    const Beside = defineComponent({ props: { step: Number }, setup: (props) => () => h('em', String(props.step)) })
    const Region = defineComponent({
      setup() {
        offerProbe({ counted: { load } })
        const params = () => (type.value === 'canvas.counted' ? { count: step.value } : {})
        const host = () =>
          h(ViewHost, { type: type.value!, params: params(), region: 'main', active: true, onFailed: failed })
        return () => h('section', [type.value ? host() : undefined, h(Beside, { step: step.value })])
      }
    })
    const { wrapper } = mountWithApp(Region, { attach: true })
    const errors = vi.fn()
    wrapper.vm.$.appContext.config.errorHandler = errors
    const show = async (next: string | undefined, count: number) => {
      type.value = next
      step.value = count
      await flushPromises()
      expect(wrapper.get('em').text()).toBe(String(count))
      expect(wrapper.findAll('.view-shell')).toHaveLength(next ? 1 : 0)
    }
    await show('canvas.counted', 1)
    expect(failed.mock.calls).toEqual([['render-failed']])
    await show(undefined, 2)
    await show('canvas.page', 3)
    await show('canvas.counted', 1)
    expect(failed.mock.calls).toEqual([['render-failed'], ['render-failed']])
    await show('canvas.counted', 4)
    expect(wrapper.get('#own').attributes('data-value')).toBe('4')
    // Steht sie schon, bleibt sie, und das nächste Zeichnen setzt es fort.
    await show('canvas.counted', 1)
    expect(wrapper.get('#own').attributes('data-value')).toBe('4')
    await show('canvas.counted', 5)
    expect(wrapper.get('#own').attributes('data-value')).toBe('5')
    expect(failed.mock.calls).toEqual([['render-failed'], ['render-failed'], [undefined]])
    wrapper.unmount()
    expect(errors).not.toHaveBeenCalled()
  })

  it('eine Ansicht, die sich selbst erst nachlädt, ist nicht ausgefallen', async () => {
    const held = heldLoader(inserting(() => false))
    const Late = defineAsyncComponent(async () => (await held.load()).default as Component)
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(Late) } })
    await flushPromises()
    expect(events).toEqual([])
    held.release()
    await flushPromises()
    expect(events).toEqual([])
    expect(wrapper.find('#own').exists()).toBe(true)
  })
})
