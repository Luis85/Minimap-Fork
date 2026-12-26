/**
 * Wann eine Ansicht nicht zu sehen ist (oberflaechen-architektur/22, A8): verdeckt, mit `KeepAlive` weggelegt oder in
 * einer Ansicht, die es selbst gerade nicht ist. Sie erfährt es als `hidden`, lädt nicht und bekommt kein Esc.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, KeepAlive, nextTick, onActivated, ref, type Ref } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import LoadingNotice from '@src/renderer/src/components/ui/LoadingNotice.vue'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion, offerProbe } from './ViewHost.testutil'

let asked: string[] = []
beforeEach(() => (asked = []))
afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
})
function escape(): boolean {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  return event.defaultPrevented
}

/** Zeigt, was sie als `hidden` bekommt, und verbraucht Esc; `inner` steht in ihr. */
const telling = (name: string, inner?: () => ReturnType<typeof h>) =>
  defineComponent({
    props: { hidden: Boolean },
    setup(props, { expose }) {
      expose({ escape: () => (asked.push(name), true), focus: () => (document.getElementById(name)?.focus(), true) })
      return () => h('div', [h('button', { id: name }, String(props.hidden)), inner?.()])
    }
  })
const nested = (type = 'canvas.other') => h(ViewHost, { type, region: 'nested', active: true })
const told = (name: string) => document.getElementById(name)?.textContent

/** Eine Region, die ihren Platz mit `KeepAlive` weglegt, solange `front` falsch ist. */
async function shelving(front: Ref<boolean>, parts: Parameters<typeof offerProbe>[0]) {
  const Region = defineComponent({
    setup() {
      offerProbe(parts)
      return () => [
        h('button', { id: 'outside' }),
        h(KeepAlive, () =>
          front.value ? h(ViewHost, { type: 'canvas.page', region: 'main', active: true }) : undefined
        )
      ]
    }
  })
  mountWithApp(Region, { attach: true })
  await flushPromises()
}

describe('ViewHost: nicht zu sehen', () => {
  it('ist die äußere verdeckt, ist es die aufgenommene auch, über jede Tiefe', async () => {
    const { props } = mountRegion({
      page: { load: loaderOf(telling('außen', nested)) },
      other: { load: loaderOf(telling('innen', () => nested('canvas.soon'))) },
      soon: { load: loaderOf(telling('zuinnerst')) }
    })
    await flushPromises()
    expect(['außen', 'innen', 'zuinnerst'].map(told)).toEqual(['false', 'false', 'false'])
    props.hidden = true
    await nextTick()
    expect(['außen', 'innen', 'zuinnerst'].map(told)).toEqual(['true', 'true', 'true'])
    props.hidden = false
    await nextTick()
    expect(['außen', 'innen', 'zuinnerst'].map(told)).toEqual(['false', 'false', 'false'])
  })

  it('die aufgenommene lädt erst, wenn auch die äußere zu sehen ist', async () => {
    const inner = heldLoader(telling('innen'))
    const more = ref(false)
    const Outer = telling('außen', () => (more.value ? nested() : h('i')))
    const { props } = mountRegion({ page: { load: loaderOf(Outer) }, other: inner })
    await flushPromises()
    props.hidden = true
    more.value = true
    await flushPromises()
    expect(inner.calls()).toBe(0)
    props.hidden = false
    await flushPromises()
    expect(inner.calls()).toBe(1)
  })

  it('verdeckt zählt nicht als Warten: Die Ladeanzeige der aufgenommenen kommt erst 300 ms nach dem Aufdecken', async () => {
    vi.useFakeTimers()
    const { wrapper, props } = mountRegion({
      page: { load: loaderOf(telling('außen', nested)) },
      other: heldLoader(telling('innen'))
    })
    const notice = () => wrapper.findComponent(LoadingNotice).exists()
    await vi.advanceTimersByTimeAsync(100)
    props.hidden = true
    await vi.advanceTimersByTimeAsync(1000)
    props.hidden = false
    await vi.advanceTimersByTimeAsync(299)
    expect(notice()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(notice()).toBe(true)
  })

  it('entsteht der Platz erst in etwas Weggelegtem, lädt er dort nicht, bekommt kein Esc und zurückgeholt den Fokus', async () => {
    const [front, more] = [ref(true), ref(false)]
    const load = vi.fn(loaderOf(telling('spät')))
    const Shelf = defineComponent({
      setup: () => () =>
        h('div', more.value ? h(ViewHost, { type: 'canvas.page', region: 'main', active: true }) : undefined)
    })
    const Region = defineComponent({
      setup() {
        offerProbe({ page: { load } })
        return () => [h('button', { id: 'outside' }), h(KeepAlive, () => (front.value ? h(Shelf) : undefined))]
      }
    })
    mountWithApp(Region, { attach: true })
    await flushPromises()
    front.value = false
    await flushPromises()
    more.value = true
    document.getElementById('outside')!.focus()
    await flushPromises()
    expect(load).not.toHaveBeenCalled()
    expect(escape()).toBe(false)
    front.value = true
    await flushPromises()
    expect(document.activeElement?.id).toBe('spät')
    expect(escape()).toBe(true)
  })

  it('eine weggelegte innere Ansicht bekommt kein Esc mehr, zurückgeholt wieder', async () => {
    const front = ref(true)
    const Outer = telling('außen', () => h(KeepAlive, () => (front.value ? nested() : undefined)))
    mountRegion({ page: { load: loaderOf(Outer) }, other: { load: loaderOf(telling('innen')) } })
    await flushPromises()
    escape()
    expect(asked).toEqual(['innen'])
    front.value = false
    await flushPromises()
    escape()
    expect(asked).toEqual(['innen', 'außen'])
    front.value = true
    await flushPromises()
    expect(told('innen')).toBe('false')
    escape()
    expect(asked).toEqual(['innen', 'außen', 'innen'])
  })

  it('legt die Region die äußere weg, geht Esc an den Rahmen, auch an der aufgenommenen vorbei', async () => {
    const front = ref(true)
    await shelving(front, {
      page: { load: loaderOf(telling('außen', nested)) },
      other: { load: loaderOf(telling('innen')) }
    })
    front.value = false
    await flushPromises()
    expect(escape()).toBe(false)
    expect(asked).toEqual([])
    front.value = true
    await flushPromises()
    expect(escape()).toBe(true)
    expect(asked).toEqual(['innen'])
  })

  it('zurückgeholt zählt sie als gezeigt und steht schon da, wenn sie es erfährt', async () => {
    const front = ref(true)
    const widths: string[] = []
    const View = defineComponent({
      setup(_props, { expose }) {
        expose({ focus: () => (document.getElementById('zurück')?.focus(), true) })
        onActivated(() => widths.push(document.querySelector<HTMLElement>('.view-shell')!.style.display))
        return () => h('button', { id: 'zurück' })
      }
    })
    await shelving(front, { page: { load: loaderOf(View) } })
    front.value = false
    await flushPromises()
    document.getElementById('outside')!.focus()
    front.value = true
    await flushPromises()
    expect(document.activeElement?.id).toBe('zurück')
    expect(widths.at(-1)).toBe('')
  })
})
