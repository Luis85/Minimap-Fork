// app-whiteboards/04: Unter dem Whiteboard steht die Seite des Agenten als Bild, damit ihre native Ansicht nicht über
// der Zeichnung liegt und keine Klicks nimmt. Das Markieren friert dieselbe Seite ein und teilt sich das Bild.
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { useInteractionFeedbackStore } from '@src/renderer/src/stores/interaction-feedback'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const item: FrameItem = {
  interactionId: 'i1',
  version: 1,
  title: 'Navigation vergleichen',
  sessionId: sid('s1'),
  state: 'pending',
  question: { id: 'layout', options: [{ id: 'side', label: 'Seitenleiste' }] },
  shownHere: true,
  guestReady: true
}
const shot = { jpeg: new Uint8Array([1]), viewport: { width: 300, height: 200 } }

enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({ addEventListener: () => {}, removeEventListener: () => {} }))
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => setTimeout(run, 0))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 200))
  URL.createObjectURL = () => 'blob:bild'
  URL.revokeObjectURL = () => {}
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function mountFrame(answer: () => unknown = () => shot) {
  const api = createFakeApi()
  api.answer(interactions.open, () => ({ tabId: 'g1' }))
  api.interactions.freezeGuest.mockImplementation(async () => answer() as never)
  const { wrapper } = mountWithApp(InteractionFrame, { props: { item }, attach: true, api })
  await flushPromises()
  /** Vier Frames: so viele braucht das Auftauen höchstens. */
  const settle = async () => {
    for (let frame = 0; frame < 4; frame++) await new Promise((done) => requestAnimationFrame(done))
    await flushPromises()
  }
  const reported = () => api.interactions.reportBounds.mock.calls.at(-1)![0]
  return { wrapper, api: api.interactions, whiteboard: useWhiteboardStore(), settle, reported }
}

describe('Seite einer Interaktion unter dem Whiteboard', () => {
  it('steht als Bild da, solange das Whiteboard an ist, auch mit dem Laserpointer', async () => {
    const { wrapper, api, whiteboard, settle } = await mountFrame()
    expect(api.freezeGuest).not.toHaveBeenCalled()
    whiteboard.toggle()
    await settle()
    expect(whiteboard.blocking).toBe(false)
    expect(wrapper.find('.frame-surface img').attributes('alt')).toBeTruthy()
    whiteboard.toggle()
    await settle()
    expect(api.thawGuest).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.frame-surface img').exists()).toBe(false)
  })

  it('lässt sie sich nicht aufnehmen, ist sie verborgen, bis das Whiteboard schließt', async () => {
    const { whiteboard, settle, reported } = await mountFrame(() => ({ reason: 'unavailable' }))
    expect(reported()).not.toHaveProperty('shown', false)
    whiteboard.toggle()
    await settle()
    expect(reported()).toHaveProperty('shown', false)
    whiteboard.toggle()
    await settle()
    expect(reported()).not.toHaveProperty('shown', false)
  })

  it('Markieren und Whiteboard teilen sich das Bild; aufgetaut wird nach dem Letzten', async () => {
    const { api, whiteboard, settle } = await mountFrame()
    const feedback = useInteractionFeedbackStore()
    whiteboard.toggle()
    await settle()
    expect(await feedback.freeze('i1', 'mark')).toBe(shot)
    expect(api.freezeGuest).toHaveBeenCalledTimes(1)
    feedback.thaw('i1', 'mark')
    expect(api.thawGuest).not.toHaveBeenCalled()
    whiteboard.toggle()
    await settle()
    expect(api.thawGuest).toHaveBeenCalledTimes(1)
  })

  it('schließt das Markieren, bevor das Bild da ist, taut die Seite danach auf', async () => {
    let finish = (_answer: unknown): void => {}
    const { api } = await mountFrame(() => new Promise((resolve) => (finish = resolve)))
    const feedback = useInteractionFeedbackStore()
    void feedback.freeze('i1', 'mark')
    feedback.thaw('i1', 'mark')
    expect(api.thawGuest).not.toHaveBeenCalled()
    finish(shot)
    await flushPromises()
    expect(api.thawGuest).toHaveBeenCalledTimes(1)
  })
})
