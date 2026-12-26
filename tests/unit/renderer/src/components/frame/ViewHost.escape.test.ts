/**
 * Esc in einer gezeigten Ansicht (oberflaechen-architektur/22, Kriterien 2 und 3, A8): Erst die innerste aufgenommene
 * Ansicht, dann die äußere, dann der Rahmen. Was darüber liegt, nimmt die Taste vorher.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion } from './ViewHost.testutil'

/** Wer gefragt wurde, in der Folge; `frame` ist der Zuhörer des Rahmens am Fenster. */
let asked: string[] = []
const frameKey = (event: KeyboardEvent): void => {
  if (event.key === 'Escape' && !event.defaultPrevented) asked.push('frame')
}
beforeEach(() => {
  asked = []
  // Der Rahmen hört schon, bevor eine innere Ansicht geladen ist.
  window.addEventListener('keydown', frameKey)
})
afterEach(() => {
  window.removeEventListener('keydown', frameKey)
  unmountLeftovers()
})

const answering = (name: string, answer: boolean, inner?: () => ReturnType<typeof h>) =>
  defineComponent({
    setup(_props, { expose }) {
      expose({ escape: () => (asked.push(name), answer) })
      return () => h('div', { class: name }, inner?.())
    }
  })
const nested = (active = true) => h(ViewHost, { type: 'canvas.other', region: 'nested', active })

function escape(init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...init })
  document.body.dispatchEvent(event)
  return event
}

describe('ViewHost: Esc', () => {
  it('verbraucht die Ansicht es, ist es erledigt; sonst geht es weiter', async () => {
    const { props } = mountRegion({
      page: { load: loaderOf(answering('ja', true)) },
      other: { load: loaderOf(answering('nein', false)) }
    })
    await flushPromises()
    expect(escape().defaultPrevented).toBe(true)
    expect(asked).toContain('ja')
    props.type = 'canvas.other'
    await flushPromises()
    asked = []
    expect(escape().defaultPrevented).toBe(false)
    expect(asked).toContain('nein')
  })

  it('fragt sie nicht unter einem Overlay, ohne Tastatur, verdeckt, bei anderer Taste oder schon verbraucht', async () => {
    const { props } = mountRegion({ page: { load: loaderOf(answering('ja', true)) } })
    await flushPromises()
    const overlays = useOverlaysStore()
    const open = overlays.open('dialog')
    escape()
    overlays.close(open)
    escape({ key: 'Enter' })
    const used = (event: Event) => event.preventDefault()
    document.body.addEventListener('keydown', used, { once: true })
    escape()
    props.active = false
    await nextTick()
    escape()
    Object.assign(props, { active: true, hidden: true })
    await nextTick()
    escape()
    expect(asked.filter((name) => name === 'ja')).toEqual([])
    props.hidden = false
    await nextTick()
    escape()
    expect(asked.filter((name) => name === 'ja')).toEqual(['ja'])
  })

  it('fragt die aufgenommene Ansicht zuerst, auch wenn ihr Code erst später kam, und erst dann die äußere', async () => {
    const inner = heldLoader(answering('innen', false))
    mountRegion({ page: { load: loaderOf(answering('außen', true, nested)) }, other: inner })
    await flushPromises()
    inner.release()
    await flushPromises()
    escape()
    expect(asked.filter((name) => name !== 'frame')).toEqual(['innen', 'außen'])
  })

  it('verbraucht die innere es, erfährt die äußere nichts davon', async () => {
    mountRegion({
      page: { load: loaderOf(answering('außen', true, nested)) },
      other: { load: loaderOf(answering('innen', true)) }
    })
    await flushPromises()
    expect(escape().defaultPrevented).toBe(true)
    expect(asked.filter((name) => name !== 'frame')).toEqual(['innen'])
  })

  it('kommt vor dem Rahmen dran, der die Region umgibt, auch mit spät geladener Ansicht', async () => {
    window.removeEventListener('keydown', frameKey)
    const late = heldLoader(answering('ja', true))
    mountRegion({ page: late })
    // Eltern hängen sich nach ihren Kindern ein: Der Zuhörer des Rahmens steht hinter dem des Platzes.
    window.addEventListener('keydown', frameKey)
    late.release()
    await flushPromises()
    escape()
    expect(asked).toEqual(['ja'])
  })

  it('ist die Ansicht abgebaut, bekommt sie es nicht mehr, während die nächste noch lädt', async () => {
    const { props } = mountRegion({
      page: { load: loaderOf(answering('alt', true)) },
      other: heldLoader(answering('neu', true))
    })
    await flushPromises()
    props.type = 'canvas.other'
    await flushPromises()
    escape()
    expect(asked).toEqual(['frame'])
  })

  it('ist die innere abgebaut, wird sie nicht mehr gefragt', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let inside = true
    const Outer = defineComponent({
      props: { params: { type: Object, required: true } },
      setup(props, { expose }) {
        expose({ escape: () => (asked.push('außen'), false) })
        return () => h('div', [String(props.params['count']), inside ? nested() : undefined])
      }
    })
    const { props } = mountRegion(
      { counted: { load: loaderOf(Outer) }, other: { load: loaderOf(answering('innen', false)) } },
      { type: 'canvas.counted', params: { count: 1 } }
    )
    await flushPromises()
    inside = false
    props.params = { count: 2 }
    await flushPromises()
    escape()
    expect(asked.filter((name) => name !== 'frame')).toEqual(['außen'])
  })
})
