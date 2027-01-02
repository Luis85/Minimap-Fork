/** Die Finger auf einem Bild: zwei vergrößern, einer verschiebt das vergrößerte, ein Doppeltipp wechselt (remote-control/227). */
import { computed, ref, type Ref } from 'vue'
import { held, pinched, toggled, whole, type Point } from '../chat/zoom'

/** So schnell und so nah folgt der zweite Tipp eines Doppeltipps. */
const DOUBLE_MS = 300
const DOUBLE_PX = 30

export function useZoom(area: Readonly<Ref<HTMLElement | null>>) {
  const zoom = ref(whole)
  const fingers = new Map<number, Point>()
  let tapped: { at: number; point: Point } | undefined

  const box = () => area.value?.getBoundingClientRect() ?? new DOMRect()
  function pointOf({ clientX, clientY }: PointerEvent): Point {
    const { left, top, width, height } = box()
    return { x: clientX - left - width / 2, y: clientY - top - height / 2 }
  }
  function down(event: PointerEvent): void {
    const point = pointOf(event)
    fingers.set(event.pointerId, point)
    area.value?.setPointerCapture?.(event.pointerId)
    if (fingers.size > 1) {
      tapped = undefined
      return
    }
    const last = tapped
    const twice =
      !!last &&
      event.timeStamp - last.at < DOUBLE_MS &&
      Math.hypot(point.x - last.point.x, point.y - last.point.y) < DOUBLE_PX
    tapped = twice ? undefined : { at: event.timeStamp, point }
    if (twice) zoom.value = held(toggled(zoom.value, point), box())
  }
  function move(event: PointerEvent): void {
    const before = fingers.get(event.pointerId)
    if (!before) return
    const now = pointOf(event)
    const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1]
    fingers.set(event.pointerId, now)
    const { scale, x, y } = zoom.value
    const next = other
      ? pinched(zoom.value, [before, other], [now, other])
      : { scale, x: x + now.x - before.x, y: y + now.y - before.y }
    zoom.value = held(next, box())
  }
  const up = ({ pointerId }: PointerEvent): void => void fingers.delete(pointerId)

  return {
    down,
    move,
    up,
    style: computed(() => ({
      transform: `translate(${zoom.value.x}px, ${zoom.value.y}px) scale(${zoom.value.scale})`
    }))
  }
}
