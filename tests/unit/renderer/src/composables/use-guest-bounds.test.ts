// Die Gastfläche meldet ihr Rechteck auch, wenn ein Vorfahr rollt (Fund G9: Die Seite „Entscheidungen“ rollt bei wenig
// Höhe, die native Ansicht des Gastes muss mitwandern). Einmal je Frame, nur bei geändertem Rechteck, nur für Vorfahren;
// Resize, ResizeObserver und Wechsel von devicePixelRatio bleiben, wie sie waren.
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, useTemplateRef } from 'vue'
import { useGuestBounds } from '@src/renderer/src/composables/use-guest-bounds'

let box = { x: 10, y: 200, width: 300, height: 240 }
let queued: (() => void)[] = []
const frame = (): void => {
  const run = queued
  queued = []
  run.forEach((callback) => callback())
}

beforeEach(() => {
  box = { x: 10, y: 200, width: 300, height: 240 }
  queued = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({ addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => queued.push(callback))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    queued[id - 1] = () => {}
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ ...box }) as DOMRect)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

/** Eine rollende Seite mit der Gastfläche darin und einem Nachbarn, der selbst rollt. */
function mountSurface() {
  const send = vi.fn()
  let generation = 0
  const Probe = defineComponent({
    setup() {
      const surface = useTemplateRef<HTMLElement>('surface')
      useGuestBounds(
        surface,
        () => 't1',
        () => true,
        () => ++generation,
        () => undefined,
        send
      )
      return () =>
        h('div', { class: 'page' }, [h('div', { class: 'scroller' }, [h('div', { ref: 'surface' })]), h('ul')])
    }
  })
  const wrapper = mount(Probe, { attachTo: document.body })
  return { wrapper, send, rects: () => send.mock.calls.map(([report]) => report.rect) }
}

const scroll = (element: Element): boolean => element.dispatchEvent(new Event('scroll'))

describe('useGuestBounds beim Rollen', () => {
  it('meldet das neue Rechteck, wenn ein Vorfahr rollt, einmal je Frame', async () => {
    const { wrapper, rects } = mountSurface()
    await nextTick()
    expect(rects()).toEqual([{ x: 10, y: 200, width: 300, height: 240 }])
    box = { ...box, y: 120 }
    scroll(wrapper.get('.scroller').element)
    scroll(wrapper.get('.page').element)
    expect(rects()).toHaveLength(1)
    frame()
    expect(rects()).toEqual([
      { x: 10, y: 200, width: 300, height: 240 },
      { x: 10, y: 120, width: 300, height: 240 }
    ])
  })

  it('meldet beim Rollen des Dokuments', async () => {
    const { rects } = mountSurface()
    await nextTick()
    box = { ...box, y: 50 }
    document.dispatchEvent(new Event('scroll'))
    frame()
    expect(rects().at(-1)).toEqual({ x: 10, y: 50, width: 300, height: 240 })
  })

  it('meldet nichts, wenn ein Nachbar rollt oder das Rechteck gleich bleibt', async () => {
    const { wrapper, rects } = mountSurface()
    await nextTick()
    box = { ...box, y: 90 }
    scroll(wrapper.get('ul').element)
    frame()
    expect(rects()).toHaveLength(1)
    box = { x: 10, y: 200, width: 300, height: 240 }
    scroll(wrapper.get('.scroller').element)
    frame()
    expect(rects()).toHaveLength(1)
  })

  it('hört nach dem Abbau nicht mehr zu und meldet keinen offenen Frame nach', async () => {
    const { wrapper, send } = mountSurface()
    await nextTick()
    const page = wrapper.get('.page').element
    box = { ...box, y: 70 }
    scroll(wrapper.get('.scroller').element)
    wrapper.unmount()
    const calls = send.mock.calls.length
    frame()
    document.body.append(page)
    scroll(page)
    frame()
    expect(send.mock.calls.length).toBe(calls)
  })
})
