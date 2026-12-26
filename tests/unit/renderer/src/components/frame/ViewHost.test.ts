/**
 * `ViewHost` zeigt eine Ansicht nur über Typ-ID und Angaben (oberflaechen-architektur/22, Kriterium 1): lädt erst beim
 * Zeigen, prüft die Angaben mit dem Schema und lässt bei einem Ausfall nur den Platz leer.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted } from 'vue'
import { unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion } from './ViewHost.testutil'

const Page = defineComponent({ render: () => h('p', { class: 'page' }, 'Seite') })
const Other = defineComponent({ render: () => h('p', { class: 'other' }, 'Andere') })
const Counted = defineComponent({
  props: { params: { type: Object, required: true } },
  setup: (props) => () => h('p', { class: 'counted' }, JSON.stringify(props.params))
})

let logged: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  // Ausfälle gehen über `reportError` auch in die Konsole; Vue warnt nach einem werfenden `setup`.
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountLeftovers()
  vi.restoreAllMocks()
})

describe('ViewHost: laden und prüfen', () => {
  it('lädt erst, wenn die Ansicht zu sehen ist, und jede nur einmal', async () => {
    const held = heldLoader(Page)
    const { wrapper, props } = mountRegion({ page: held, other: { load: loaderOf(Other) } }, { hidden: true })
    await flushPromises()
    expect(held.calls()).toBe(0)

    props.hidden = false
    await nextTick()
    expect(held.calls()).toBe(1)
    held.release()
    await flushPromises()
    expect(wrapper.find('.page').exists()).toBe(true)

    // Verdeckt bleibt sie stehen; zurück zu ihr lädt sie nicht noch einmal und steht im selben Zeichnen da.
    props.hidden = true
    await nextTick()
    expect(wrapper.find('.page').exists()).toBe(true)
    expect(wrapper.get('.view-shell').attributes('style')).toContain('display: none')
    Object.assign(props, { hidden: false, type: 'canvas.other' })
    await flushPromises()
    expect(wrapper.find('.other').exists()).toBe(true)
    props.type = 'canvas.page'
    await nextTick()
    expect(wrapper.find('.page').exists()).toBe(true)
    expect(held.calls()).toBe(1)
  })

  it('lädt vorab, was `eager` ist: Gezeigt, steht es im selben Zeichnen da', async () => {
    const load = vi.fn(loaderOf(Page))
    const { wrapper, props } = mountRegion({ soon: { load } })
    expect(load).toHaveBeenCalledTimes(1)
    await flushPromises()
    props.type = 'canvas.soon'
    await nextTick()
    expect(wrapper.find('.page').exists()).toBe(true)
  })

  it('gibt der Ansicht, was ihr Schema aus den Angaben macht, und behält bei neuen Angaben die Instanz', async () => {
    const { wrapper, props } = mountRegion(
      { counted: { load: loaderOf(Counted) } },
      { type: 'canvas.counted', params: { count: 1, fremd: true } }
    )
    await flushPromises()
    const shown = wrapper.get('.counted')
    expect(shown.text()).toBe('{"count":1,"step":1}')
    props.params = { count: 2 }
    await nextTick()
    expect(shown.text()).toBe('{"count":2,"step":1}')
    expect(wrapper.get('.counted').element).toBe(shown.element)
  })

  it('ungültige Angaben laden und zeigen nichts, mit Grund; gültige danach zeigen die Ansicht', async () => {
    const load = vi.fn(loaderOf(Counted))
    const { wrapper, props, events } = mountRegion(
      { counted: { load } },
      { type: 'canvas.counted', params: { count: 'zwei' } }
    )
    await flushPromises()
    expect(load).not.toHaveBeenCalled()
    expect(wrapper.find('.counted').exists()).toBe(false)
    expect(events).toEqual([['failed', 'invalid-params']])

    props.params = { count: 2 }
    await flushPromises()
    expect(wrapper.find('.counted').exists()).toBe(true)
    // Und umgekehrt: Lehnt das Schema neue Angaben ab, bleibt die alte Ansicht nicht mit ihnen stehen.
    props.params = {}
    await nextTick()
    expect(wrapper.find('.counted').exists()).toBe(false)
  })

  it('eine unbekannte Art zeigt nichts und nennt den Grund', async () => {
    const { wrapper, events } = mountRegion({}, { type: 'canvas.fehlt' })
    await flushPromises()
    expect(wrapper.get('.view-shell').element.childElementCount).toBe(0)
    expect(events).toEqual([['failed', 'unknown-type']])
  })

  it('reicht close der Ansicht an die Region weiter', async () => {
    const Closing = defineComponent({
      emits: ['close'],
      setup:
        (_props, { emit }) =>
        () =>
          h('button', { id: 'close', onClick: () => emit('close') })
    })
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(Closing) } })
    await flushPromises()
    await wrapper.get('#close').trigger('click')
    expect(events).toEqual([['close']])
  })
})

describe('ViewHost: Ausfall', () => {
  it('scheitert das Laden, bleibt der Platz leer; nach einer anderen Ansicht lädt sie neu', async () => {
    const load = vi.fn(loaderOf(Page)).mockRejectedValueOnce(new Error('weg'))
    const { wrapper, props, events } = mountRegion({ page: { load }, other: { load: loaderOf(Other) } })
    await flushPromises()
    expect(events).toEqual([['failed', 'load-failed']])
    expect(logged).toHaveBeenCalledWith('Ansicht laden: canvas.page:', expect.any(Error))
    expect(wrapper.find('#outside').exists()).toBe(true)

    props.type = 'canvas.other'
    await flushPromises()
    props.type = 'canvas.page'
    await flushPromises()
    expect(wrapper.find('.page').exists()).toBe(true)
  })

  it.each([
    [
      'beim Aufbau',
      {
        setup: () => {
          throw new Error('Aufbau')
        }
      }
    ],
    [
      'beim Zeichnen',
      {
        render: () => {
          throw new Error('Zeichnen')
        }
      }
    ]
  ])('wirft sie %s, geht nur sie', async (_name, broken) => {
    const { wrapper, props, events } = mountRegion({
      page: { load: loaderOf(broken as never) },
      other: { load: loaderOf(Other) }
    })
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.get('.view-shell').element.childElementCount).toBe(0)
    props.type = 'canvas.other'
    await flushPromises()
    expect(wrapper.find('.other').exists()).toBe(true)
  })

  it('wirft sie erst bei neuen Angaben, fällt sie dann aus; andere Angaben zeigen sie wieder', async () => {
    const Picky = defineComponent({
      props: { params: { type: Object, required: true } },
      setup: (props) => () => {
        if (props.params['count'] === 13) throw new Error('dreizehn')
        return h('p', { class: 'picky' }, String(props.params['count']))
      }
    })
    const { wrapper, props, events } = mountRegion(
      { counted: { load: loaderOf(Picky) } },
      { type: 'canvas.counted', params: { count: 1 } }
    )
    await flushPromises()
    props.params = { count: 13 }
    await flushPromises()
    expect(wrapper.find('.picky').exists()).toBe(false)
    expect(events).toEqual([['failed', 'render-failed']])
    props.params = { count: 14 }
    await flushPromises()
    expect(wrapper.get('.picky').text()).toBe('14')
  })

  it('ein Fehler aus einem Beobachter oder Hook lässt sie stehen', async () => {
    const Late = defineComponent({
      setup() {
        onMounted(() => {
          throw new Error('nach dem Einhängen')
        })
        return () => h('p', { class: 'late' })
      }
    })
    const errorHandler = vi.fn()
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(Late) } }, {}, errorHandler)
    await flushPromises()
    expect(errorHandler).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.late').exists()).toBe(true)
    expect(events).toEqual([])
  })

  it('kommt der Code einer Ansicht erst, wenn der Platz schon eine andere zeigt, bleibt diese', async () => {
    const [slow, gone] = [heldLoader(Page), heldLoader(Page)]
    const { wrapper, props, events } = mountRegion({ page: slow, other: { load: loaderOf(Other) }, counted: gone })
    await nextTick()
    Object.assign(props, { type: 'canvas.counted', params: { count: 1 } })
    await nextTick()
    Object.assign(props, { type: 'canvas.other', params: {} })
    await flushPromises()
    slow.release()
    gone.refuse(new Error('weg'))
    await flushPromises()
    expect(wrapper.find('.other').exists()).toBe(true)
    expect(wrapper.find('.page').exists()).toBe(false)
    expect(events).toEqual([])
  })
})
