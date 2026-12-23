import { mountWithApp } from '@tests/unit/mount'
import type { Language } from '@src/shared/i18n'
import WhiteboardSurface from '@src/renderer/src/components/whiteboard/WhiteboardSurface.vue'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWhiteboardStore } from '@src/renderer/src/stores/whiteboard'
import type { Tool } from '@src/renderer/src/whiteboard/tools'

/** Das eingeschaltete Whiteboard über einem Fenster im Raster. */
export function mountWhiteboard(tool: Tool = 'pen', language: Language = 'de') {
  // happy-dom kennt die Zeigerbindung nicht an jedem Element.
  HTMLElement.prototype.setPointerCapture ??= () => {}
  const { wrapper } = mountWithApp(WhiteboardSurface, { attach: true, language })
  const store = useWhiteboardStore()
  store.toggle()
  store.tool = tool
  const surface = wrapper.get<HTMLElement>('section')
  const button = (name: string) => wrapper.get<HTMLElement>(`button[aria-label="${name}"]`)
  /** Zieht mit der linken Maustaste über die Punkte. */
  async function drag(...points: [number, number][]): Promise<void> {
    const [first, ...rest] = points
    await surface.trigger('pointerdown', { button: 0, clientX: first![0], clientY: first![1] })
    for (const [clientX, clientY] of rest) await surface.trigger('pointermove', { clientX, clientY })
    await surface.trigger('pointerup')
  }
  const strokes = (): string[] => wrapper.findAll('.strokes path').map((path) => path.attributes('d') ?? '')
  const press = async (key: string, more: KeyboardEventInit = {}): Promise<void> => {
    const target = document.activeElement ?? document.body
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }))
    await wrapper.vm.$nextTick()
  }
  return { wrapper, store, view: useViewStore(), surface, button, drag, strokes, press }
}
