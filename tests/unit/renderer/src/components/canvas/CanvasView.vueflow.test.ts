import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openBoard, SAVE_DELAY_MS } from './CanvasView.testutil'

// Ein Board mit dem echten Vue Flow: was erst die Bibliothek selbst tut (whiteboard-canvas/03 und 07).

vi.mock('@src/renderer/src/preview/renderer', () => ({
  createRenderer: () => ({ render: vi.fn(), close: vi.fn() })
}))

const boards: { unmount(): void }[] = []
beforeEach(() => {
  // happy-dom legt nichts aus; ohne Maße zeichnet Vue Flow keine Karten.
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(600)
})
afterEach(() => {
  for (const wrapper of boards.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
})

async function openReal() {
  const app = await openBoard()
  const { wrapper } = app
  boards.push(wrapper)
  await vi.waitFor(() => expect(wrapper.findAll('.vue-flow__node')).toHaveLength(2))
  const card = (id: string) => wrapper.get<HTMLElement>(`.vue-flow__node[data-id="${id}"]`)
  const press = async (element: HTMLElement, key: string) => {
    element.focus()
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await flushPromises()
  }
  return { ...app, card, press }
}

describe('Board mit echtem Vue Flow', () => {
  it('Fläche und Karten sind mit Tab erreichbar und haben Namen', async () => {
    const { wrapper, card } = await openReal()
    expect(wrapper.get('.vue-flow').attributes()).toMatchObject({ tabindex: '0', 'aria-label': 'Zeichenfläche' })
    expect(card('a').attributes()).toMatchObject({ tabindex: '0', 'aria-label': 'Text · Eins' })
  })

  it('Enter wählt die Karte mit Fokus, ein Klick auf die freie Fläche hebt die Auswahl auf', async () => {
    const { wrapper, card, press } = await openReal()
    await press(card('a').element, 'Enter')
    expect(card('a').classes()).toContain('selected')
    expect(card('b').classes()).not.toContain('selected')
    expect(wrapper.find('[aria-label="Schnellbearbeitung"]').exists()).toBe(true)
    await wrapper.get('.vue-flow__pane').trigger('click')
    await flushPromises()
    expect(card('a').classes()).not.toContain('selected')
    expect(wrapper.find('[aria-label="Schnellbearbeitung"]').exists()).toBe(false)
  })

  it('+, − und Pfeile ändern den Ausschnitt und schreiben nichts', async () => {
    const { wrapper, press, api } = await openReal()
    const view = () => wrapper.get('.vue-flow__viewport').attributes('style')
    const before = view()
    await press(wrapper.get<HTMLElement>('.vue-flow').element, 'ArrowRight')
    await vi.waitFor(() => expect(view()).not.toBe(before))
    const panned = view()
    await press(wrapper.get<HTMLElement>('.vue-flow').element, '+')
    await vi.waitFor(() => expect(view()).not.toBe(panned))
    const zoomed = view()
    await press(wrapper.get<HTMLElement>('.vue-flow').element, '-')
    await vi.waitFor(() => expect(view()).not.toBe(zoomed))
    await new Promise((done) => setTimeout(done, SAVE_DELAY_MS * 2))
    expect(api.canvas.save).not.toHaveBeenCalled()
  })
})
