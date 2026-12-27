/**
 * Lässt das Eingabefeld von der Kapsel zum Kasten wachsen und zurück, im Takt der Tastatur (remote-control/231, 219).
 * Beide Bewegungen beginnen mit demselben Bild: Zu sehen ist eine einzige. Beim Öffnen gleitet die Textzeile mit. Schließen
 * kann sich nur ein leeres Feld: Der Platzhalter erscheint dann gleich an seinem Platz in der Kapsel (278).
 */
import { watch, type Ref } from 'vue'
import { KEYBOARD_TIMING, moves } from '../frame/glide'

/** `line`: die Zeile mit dem Text, die dabei ihren Platz wechselt. `open`: was die Form bestimmt. */
export function useGrowth(
  box: Readonly<Ref<HTMLElement | null>>,
  line: Readonly<Ref<HTMLElement | null>>,
  open: () => boolean
): void {
  const seen = () => {
    if (!box.value || !line.value) return undefined
    const outer = box.value.getBoundingClientRect()
    const inner = line.value.getBoundingClientRect()
    return {
      height: outer.height,
      margin: getComputedStyle(box.value).marginLeft,
      x: inner.left - outer.left,
      // Die Unterkante steht still, der Rest wächst nach oben.
      y: inner.bottom - outer.bottom
    }
  }
  let before: ReturnType<typeof seen>
  let running: (Animation | undefined)[] = []
  watch(open, () => (before = seen()))
  watch(
    open,
    () => {
      // Erst anhalten, dann messen: Mitten in einer Bewegung stünde sonst deren Höhe als Ziel da (278).
      for (const animation of running) animation?.finish()
      running = []
      const now = seen()
      if (!before || !now || !moves()) return
      const { x, y } = before
      const shape = ({ height, margin }: typeof now) => ({ height: `${height}px`, marginInline: margin })
      const from = open() ? { transform: `translate(${x - now.x}px, ${y - now.y}px)` } : { opacity: 0 }
      running = [
        // Mit beiden Enden: Zu einer Höhe, die sich aus dem Inhalt ergibt, gäbe es keinen Weg dazwischen.
        box.value?.animate([shape(before), shape(now)], KEYBOARD_TIMING),
        line.value?.animate([{ ...from, offset: 0 }], KEYBOARD_TIMING)
      ]
    },
    { flush: 'post' }
  )
}
