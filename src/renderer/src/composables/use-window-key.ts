import { onScopeDispose } from 'vue'
import { useOverlaysStore } from '../stores/overlays'
import { whenMounted } from './use-dom-event'
import type { OverlayHandle } from './use-overlay'

export interface WindowKeyOptions {
  /** Im Erfassen, vor den Elementen. */
  capture?: boolean
  type?: 'keydown' | 'keyup'
  /** Die Taste gehört diesem Overlay, wenn es oben liegt. Ohne: der Ansicht, wenn kein Overlay darüber liegt. */
  owner?: OverlayHandle
  /** Auch unter einem Overlay, etwa Alt für das Menü der App. */
  always?: boolean
  /** Im Aufsteigen vor allen anderen Zuhörern von hier, auch wenn er sich nach ihnen anmeldet. */
  first?: boolean
}

type KeyListener = (event: KeyboardEvent) => void

/** Die Zuhörer mit `first`. Gefragt werden sie vom ersten Zuhörer am Fenster, den die Taste im Aufsteigen erreicht. */
const firsts = { keydown: new Set<KeyListener>(), keyup: new Set<KeyListener>() }
const askedFirst = new WeakSet<Event>()
function askFirsts(event: KeyboardEvent, type: 'keydown' | 'keyup'): void {
  if (askedFirst.has(event)) return
  askedFirst.add(event)
  for (const first of [...firsts[type]]) first(event)
}

/**
 * Tasten am Fenster (user-interface/03), der einzige Weg zu `window.addEventListener('keydown', …)`
 * in der Oberfläche (Lint). Fragt den Stapel der Overlays: Die Taste bekommt nur,
 * wem sie gehört. Angemeldet wird beim Einhängen, damit die Reihenfolge am Fenster
 * die des Dokuments bleibt (Kinder vor Eltern), nach dem Einhängen sofort (`whenMounted`, etwa aus dem `follow()`
 * eines Stores); abgemeldet mit dem Besitzer.
 */
export function useWindowKey(handler: (event: KeyboardEvent) => void, options: WindowKeyOptions = {}): void {
  const { capture = false, type = 'keydown', owner, always = false, first = false } = options
  const overlays = useOverlaysStore()

  // Hält den Stand des Stapels fest, bevor ein Element die Taste sieht.
  const note = (event: KeyboardEvent): void => void overlays.topAt(event)
  const listener = (event: KeyboardEvent): void => {
    const top = overlays.topAt(event)
    if (always || (owner ? owner.isTop(event) : !top)) handler(event)
  }

  const bubbling = (event: KeyboardEvent): void => {
    askFirsts(event, type)
    if (!first) listener(event)
  }
  const heard = capture ? listener : bubbling

  function add(): void {
    if (first) firsts[type].add(listener)
    window.addEventListener(type, note, true)
    window.addEventListener(type, heard, capture)
  }
  whenMounted(add)
  onScopeDispose(() => {
    window.removeEventListener(type, note, true)
    window.removeEventListener(type, heard, capture)
    firsts[type].delete(listener)
  })
}
