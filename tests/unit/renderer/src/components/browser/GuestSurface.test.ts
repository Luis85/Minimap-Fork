import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { browser } from '@src/shared/contract/browser'
import GuestSurface from '@src/renderer/src/components/browser/GuestSurface.vue'
import { useDrawerStore } from '@src/renderer/src/stores/drawer'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { mountWithApp } from '@tests/unit/mount'

let observed: (() => void) | undefined
const ratio: { listeners: (() => void)[] } = { listeners: [] }
let box = { x: 220, y: 124, width: 600, height: 480 }
let queued: (() => void)[] = []

/** Lässt einen Frame laufen: die angemeldeten `requestAnimationFrame` und was danach wartet. */
async function frame(): Promise<void> {
  const now = queued
  queued = []
  for (const callback of now) callback()
  await flushPromises()
}

beforeEach(() => {
  ratio.listeners = []
  box = { x: 220, y: 124, width: 600, height: 480 }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observed = callback
      }
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: (_type: string, listener: () => void) => ratio.listeners.push(listener),
    removeEventListener: () => {}
  }))
  queued = []
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => queued.push(callback))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({ ...box }) as DOMRect)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountSurface(hidden = false) {
  const mounted = mountWithApp(GuestSurface, { props: { tabId: 't1', hidden }, attach: true })
  mounted.api.answer(browser.freeze, () => ({ frozenId: 'f1', documentEpoch: 1, jpeg: new Uint8Array([0xff, 0xd8]) }))
  return mounted
}

const reports = (api: ReturnType<typeof mountSurface>['api']) =>
  api.browser.reportBounds.mock.calls.map(([report]) => report)

describe('Gastfläche: Rechteck mit Generation (design-studio/09)', () => {
  it('meldet ihr Rechteck in CSS-Pixeln ohne Zoom bei ResizeObserver, resize und Wechsel von devicePixelRatio', async () => {
    const { api, wrapper } = mountSurface()
    await flushPromises()
    box = { ...box, width: 640 }
    observed?.()
    window.dispatchEvent(new Event('resize'))
    for (const listener of [...ratio.listeners]) listener()
    const sent = reports(api)
    expect(sent.at(0)).toEqual({ tabId: 't1', generation: 1, rect: { x: 220, y: 124, width: 600, height: 480 } })
    expect(sent.at(-1)).toMatchObject({ rect: { width: 640 } })
    expect(sent.length).toBeGreaterThanOrEqual(4)
    const generations = sent.map((report) => report.generation)
    expect(generations).toEqual([...generations].sort((a, b) => a - b))
    expect(new Set(generations).size).toBe(generations.length)
    wrapper.unmount()
    expect(reports(api).at(-1)).toMatchObject({ tabId: 't1', shown: false })
  })

  it('meldet verborgen, solange die Seite verdeckt ist oder keine Fläche hat', async () => {
    const { api, wrapper } = mountSurface(true)
    await flushPromises()
    expect(reports(api).at(-1)).toMatchObject({ shown: false })
    await wrapper.setProps({ hidden: false })
    expect(reports(api).at(-1)).toMatchObject({ rect: { width: 600 } })
    box = { ...box, width: 0 }
    observed?.()
    expect(reports(api).at(-1)).toMatchObject({ shown: false })
  })
})

describe('Gastfläche: Einfrieren unter Flächen der App (design-studio/09)', () => {
  it('friert bei einem Dialog ein, malt das Bild und verbirgt; beim Schließen taut sie auf, das Bild geht zwei Frames später', async () => {
    const { api, wrapper } = mountSurface()
    await flushPromises()
    const overlay = useOverlaysStore().open('dialog')
    await flushPromises()
    expect(api.browser.freeze).toHaveBeenCalledWith({ tabId: 't1' })
    expect(wrapper.find('img').exists()).toBe(true)
    expect(api.browser.hide).not.toHaveBeenCalled()
    await frame()
    expect(api.browser.hide).toHaveBeenCalledWith({ tabId: 't1', frozenId: 'f1' })
    useOverlaysStore().close(overlay)
    await flushPromises()
    expect(api.browser.thaw).toHaveBeenCalledWith({ tabId: 't1' })
    await frame()
    expect(wrapper.find('img').exists()).toBe(true)
    await frame()
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('friert auch unter einem HTML-Menü und der Schublade ein, nicht ohne Fläche (natives Menü)', async () => {
    const { api } = mountSurface()
    await flushPromises()
    expect(api.browser.freeze).not.toHaveBeenCalled()
    const menu = useOverlaysStore().open('menu')
    await flushPromises()
    expect(api.browser.freeze).toHaveBeenCalledTimes(1)
    useOverlaysStore().close(menu)
    await flushPromises()
    const drawer = useDrawerStore()
    drawer.narrow = true
    drawer.open = true
    await flushPromises()
    expect(api.browser.freeze).toHaveBeenCalledTimes(2)
  })

  it('verbirgt die View ohne Bild, wenn die Aufnahme abgewiesen wird, und meldet danach wieder ihr Rechteck', async () => {
    const { api, wrapper } = mountSurface()
    api.answer(browser.freeze, () => ({ reason: 'crashed' }))
    await flushPromises()
    const overlay = useOverlaysStore().open('dialog')
    await flushPromises()
    expect(reports(api).at(-1)).toMatchObject({ shown: false })
    expect(wrapper.find('img').exists()).toBe(false)
    useOverlaysStore().close(overlay)
    await flushPromises()
    expect(reports(api).at(-1)).toMatchObject({ rect: { width: 600 } })
  })
})
