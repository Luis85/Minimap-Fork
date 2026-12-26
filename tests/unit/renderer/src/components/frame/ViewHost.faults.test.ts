/**
 * Die Ränder von `ViewHost` (oberflaechen-architektur/22): wann ein Ausfall gemeldet wird und wann nicht mehr, was eine
 * Ansicht mit werfendem `focus()` oder `escape()` anrichtet, und wann sie neu entsteht oder still bleibt.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, watch } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import LoadingNotice from '@src/renderer/src/components/ui/LoadingNotice.vue'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { useWindowKey } from '@src/renderer/src/composables/use-window-key'
import { handlesEscape } from '@src/renderer/src/preview/escape'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion, offerProbe } from './ViewHost.testutil'

const Plain = defineComponent({ render: () => h('p', { class: 'plain' }) })
const refusing = { load: async () => Promise.reject(new Error('weg')) }

let logged: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const reports = (operation: string) =>
  logged.mock.calls.filter(([said]: unknown[]) => String(said).startsWith(operation)).length
const escape = () => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event
}

describe('ViewHost: ein Ausfall je Inhalt', () => {
  it('meldet jede unbekannte Art und nach der Erholung, dass keiner mehr gilt', async () => {
    const { props, events, wrapper } = mountRegion({}, { type: 'canvas.fehlt' })
    await flushPromises()
    props.type = 'canvas.fehlt-auch'
    await flushPromises()
    expect(events).toEqual([
      ['failed', 'unknown-type'],
      ['failed', 'unknown-type']
    ])
    props.type = 'canvas.page'
    await flushPromises()
    expect(events.at(-1)).toEqual(['failed', undefined])
    expect(wrapper.get('.view-shell').attributes('aria-label')).toBe('Probe')
    props.type = 'canvas.other'
    await flushPromises()
    expect(events).toHaveLength(3)
  })

  it('meldet nach einem Fehlschlag die nächste Ansicht nicht als ausgefallen', async () => {
    const { props, events } = mountRegion({ page: refusing, other: { load: loaderOf(Plain) } })
    await flushPromises()
    props.type = 'canvas.other'
    await flushPromises()
    expect(events).toEqual([
      ['failed', 'load-failed'],
      ['failed', undefined]
    ])
  })

  it('meldet andere ungültige Angaben neu, dieselben in einem neuen Objekt nicht', async () => {
    const { props, events } = mountRegion({}, { type: 'canvas.counted', params: { count: 'a' } })
    await flushPromises()
    props.params = { count: 'a' }
    await flushPromises()
    expect(events).toHaveLength(1)
    props.params = { count: 'b' }
    await flushPromises()
    expect(events).toEqual([
      ['failed', 'invalid-params'],
      ['failed', 'invalid-params']
    ])
  })

  it('nennt einen Fehler beim Prüfen im Protokoll', async () => {
    const params = {
      get count() {
        throw new Error('kaputte Angabe')
      }
    }
    const { events } = mountRegion({}, { type: 'canvas.counted', params })
    await flushPromises()
    expect(events).toEqual([['failed', 'invalid-params']])
    expect(reports('Angaben prüfen: canvas.counted')).toBe(1)
  })

  it('trägt der Platz nach einem Ausfall keinen Namen einer Ansicht, die nicht dasteht', async () => {
    const { wrapper } = mountRegion({ page: refusing })
    await flushPromises()
    expect(wrapper.get('.view-shell').attributes('aria-label')).toBeUndefined()
  })

  it('ein Modul ohne default ist nicht geladen, statt ohne Ende zu laden', async () => {
    vi.useFakeTimers()
    const { wrapper, events } = mountRegion({ page: { load: async () => ({}) as { default: object } } })
    await vi.advanceTimersByTimeAsync(300)
    expect(events).toEqual([['failed', 'load-failed']])
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
  })

  it('ein Fehlschlag, auf den zwei Versuche warten, steht einmal im Protokoll', async () => {
    const held = heldLoader(Plain)
    const { props, events } = mountRegion({ counted: held }, { type: 'canvas.counted', params: { count: 1 } })
    for (const count of [2, 1]) {
      props.params = { count }
      await nextTick()
    }
    held.refuse(new Error('weg'))
    await flushPromises()
    expect(events).toEqual([['failed', 'load-failed']])
    expect(reports('Ansicht laden')).toBe(1)
  })

  it('scheitert der Lader erst nach dem Abbau, bleibt es still', async () => {
    const held = heldLoader(Plain)
    const { wrapper, events } = mountRegion({ page: held })
    await nextTick()
    wrapper.unmount()
    held.refuse(new Error('weg'))
    await flushPromises()
    expect(events).toEqual([])
    expect(logged).not.toHaveBeenCalled()
  })

  it('verdeckt und wieder gezeigt ist nach einem Ausfall kein neuer Versuch', async () => {
    const load = vi.fn(refusing.load)
    const { props } = mountRegion({ page: { load } })
    await flushPromises()
    props.hidden = true
    await flushPromises()
    props.hidden = false
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(1)
  })
})

describe('ViewHost: werfende Ansicht', () => {
  it('wirft focus(), bekommt die Hülle den Fokus, und der Fehler steht im Protokoll', async () => {
    const Bad = defineComponent({
      setup(_props, { expose }) {
        expose({
          focus: () => {
            throw new Error('Fokus')
          }
        })
        return () => h('p')
      }
    })
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(Bad) } })
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('.view-shell').element)
    expect(reports('Ansicht focus: canvas.page')).toBe(1)
    expect(events).toEqual([])
  })

  it('wirft escape() der inneren, wird die äußere trotzdem gefragt', async () => {
    const outer = vi.fn(() => true)
    const Outer = defineComponent({
      setup(_props, { expose }) {
        expose({ escape: outer })
        return () => h('div', h(ViewHost, { type: 'canvas.other', region: 'nested', active: true }))
      }
    })
    const Inner = defineComponent({
      setup(_props, { expose }) {
        expose({
          escape: () => {
            throw new Error('Esc')
          }
        })
        return () => h('p')
      }
    })
    mountRegion({ page: { load: loaderOf(Outer) }, other: { load: loaderOf(Inner) } })
    await flushPromises()
    expect(escape().defaultPrevented).toBe(true)
    expect(outer).toHaveBeenCalledTimes(1)
    expect(reports('Ansicht escape: canvas.other')).toBe(1)
  })

  it('nur `true` verbraucht Esc', async () => {
    const Vague = defineComponent({
      setup(_props, { expose }) {
        expose({ escape: () => 'vielleicht' })
        return () => h('p')
      }
    })
    mountRegion({ page: { load: loaderOf(Vague) } })
    await flushPromises()
    expect(escape().defaultPrevented).toBe(false)
  })
})

describe('ViewHost: Esc vor dem Rahmen', () => {
  it('auch wenn der Platz erst nach dem Rahmen entsteht', async () => {
    const asked: string[] = []
    const shown = ref(false)
    const View = defineComponent({
      setup(_props, { expose }) {
        expose({ escape: () => (asked.push('Ansicht'), true) })
        return () => h('p')
      }
    })
    const Frame = defineComponent({
      setup() {
        offerProbe({ page: { load: loaderOf(View) } })
        useWindowKey((event) => {
          if (handlesEscape(event, true)) asked.push('Rahmen')
        })
        return () => (shown.value ? h(ViewHost, { type: 'canvas.page', region: 'main', active: true }) : undefined)
      }
    })
    mountWithApp(Frame, { attach: true })
    await flushPromises()
    shown.value = true
    await flushPromises()
    escape()
    expect(asked).toEqual(['Ansicht'])
  })
})

describe('ViewHost: was die Ansicht erfährt', () => {
  it('dieselben Angaben in einem neuen Objekt stoßen sie nicht an', async () => {
    const changed = vi.fn()
    const Watching = defineComponent({
      props: { params: { type: Object, required: true } },
      setup(props) {
        watch(() => props.params, changed)
        return () => h('p')
      }
    })
    const { props } = mountRegion(
      { counted: { load: loaderOf(Watching) } },
      { type: 'canvas.counted', params: { count: 1 } }
    )
    await flushPromises()
    props.params = { count: 1 }
    await flushPromises()
    expect(changed).not.toHaveBeenCalled()
    props.params = { count: 2 }
    await flushPromises()
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('eine andere Art mit derselben Komponente ist eine neue Instanz', async () => {
    const made = vi.fn()
    const View = defineComponent({ setup: () => (made(), () => h('p')) })
    const load = loaderOf(View)
    const { props } = mountRegion({ page: { load }, other: { load } })
    await flushPromises()
    props.type = 'canvas.other'
    await flushPromises()
    expect(made).toHaveBeenCalledTimes(2)
  })

  it('ob sie verdeckt ist', async () => {
    const Hiding = defineComponent({
      props: { hidden: Boolean },
      setup: (props) => () => h('p', { class: 'hiding' }, String(props.hidden))
    })
    const { wrapper, props } = mountRegion({ page: { load: loaderOf(Hiding) } })
    await flushPromises()
    expect(wrapper.get('.hiding').text()).toBe('false')
    props.hidden = true
    await nextTick()
    expect(wrapper.get('.hiding').text()).toBe('true')
  })

  it('verdeckt während des Ladens steht keine Ladeanzeige da', async () => {
    vi.useFakeTimers()
    const { wrapper, props } = mountRegion({ page: heldLoader(Plain) })
    await vi.advanceTimersByTimeAsync(100)
    props.hidden = true
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
  })

  it('Code einer abgeschalteten Erweiterung lädt nicht vorab, nach dem Einschalten schon', async () => {
    const load = vi.fn(loaderOf(Plain))
    const Region = defineComponent({
      setup() {
        usePluginStates().setEnabled('canvas', false)
        offerProbe({ soon: { load } })
        return () => h(ViewHost, { type: 'canvas.fehlt', region: 'main', active: true })
      }
    })
    mountWithApp(Region, { attach: true })
    await flushPromises()
    expect(load).not.toHaveBeenCalled()
    usePluginStates().setEnabled('canvas', true)
    await flushPromises()
    expect(load).toHaveBeenCalledTimes(1)
  })
})
