/**
 * Vor und Zurück mit einem Wisch, vom Rand (remote-control/201) oder von überall, wo nichts anderes dem Finger folgt
 * (225). Nur vom Home-Bildschirm eines iPhones oder iPads: Dort fehlt die Geste, in Safari und auf Android liefern
 * Browser und System sie selbst, und zwei gingen zwei Schritte.
 */
import { onScopeDispose, shallowRef, type Ref } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { counts, edgeAt, inward, isSwipe, progress, sideOf, type Edge } from '../frame/edge-swipe'
import { isFree, isGrip, isSelecting } from '../frame/pan'
import { fromHomeScreen } from '../frame/status-bar'

/** Was beim Ziehen zu sehen ist. */
export interface Pull {
  edge: Edge
  /** 0 bis 1; mit 1 gilt der Wisch. */
  amount: number
}

interface Swipe {
  /** Mitten im Inhalt erst bekannt, sobald die Richtung feststeht. */
  edge: Edge | undefined
  /** Er begann nicht am Rand. */
  inside: boolean
  target: Element
  id: number
  x: number
  y: number
  /** Er geht ins Bild und nicht senkrecht. */
  going: boolean
  last: { x: number; at: number }
  speed: number
  /** Nimmt die Zuhörer am berührten Element weg. */
  end: AbortController
}

/** Der Finger gehört schon jemand anderem: Er zieht etwas oder markiert Text. */
const isTaken = (target: Element): boolean =>
  isGrip(target) || isSelecting(target) || getSelection()?.isCollapsed === false

/** `ways`: was hinter dem Rand liegt, gefragt beim Beginn und noch einmal beim Loslassen; ohne geschieht nichts. */
export function useEdgeSwipe(
  area: Readonly<Ref<HTMLElement | null>>,
  ways: Record<Edge, () => (() => void) | undefined>
): Readonly<Ref<Pull | undefined>> {
  const pull = shallowRef<Pull>()
  let swipe: Swipe | undefined

  function cancel(): void {
    swipe?.end.abort()
    swipe = undefined
    pull.value = undefined
  }
  function start(event: TouchEvent): void {
    cancel()
    const { touches, target } = event
    const [finger] = touches
    if (!finger || touches.length > 1 || !(target instanceof Element) || !area.value?.contains(target)) return
    const edge = edgeAt(finger.clientX, window.innerWidth)
    // Wer die Seite vergrößert hat, verschiebt mit dem Finger den Ausschnitt.
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.01
    if (zoomed || isTaken(target) || (edge && !ways[edge]())) return
    const { identifier: id, clientX: x, clientY: y } = finger
    const last = { x, at: event.timeStamp }
    swipe = { edge, inside: !edge, target, id, x, y, going: false, last, speed: 0, end: new AbortController() }
    // Am Element selbst: Nimmt ein neuer Stand es weg, kommt sein Ende nicht mehr beim Dokument an.
    const { signal } = swipe.end
    target.addEventListener('touchend', release, { signal })
    target.addEventListener('touchcancel', cancel, { signal })
  }
  /** Woher der Wisch kommt; `false`, wenn er keiner ist. Einmal entschieden, bleibt es dabei. */
  function direction({ edge, inside, target, going }: Swipe, dx: number, dy: number): Edge | false | undefined {
    if (edge && going) return edge
    if (edge && !inside) {
      const swiped = isSwipe(edge, dx, dy)
      return swiped && edge
    }
    const side = sideOf(dx, dy)
    // Inzwischen kann ein langer Druck die Zeile gegriffen oder Text markiert haben.
    return side && !isTaken(target) && isFree(target, side) && ways[side]() ? side : side && false
  }
  function move(event: TouchEvent): void {
    const now = swipe
    if (!now) return
    const finger = [...event.touches].find(({ identifier }) => identifier === now.id)
    // Rollt der Browser schon, ist es sein Wisch.
    if (!finger || event.touches.length > 1 || !event.cancelable) return cancel()
    const dx = finger.clientX - now.x
    const edge = direction(now, dx, finger.clientY - now.y)
    if (edge === undefined) return
    if (!edge) return cancel()
    now.edge = edge
    now.going = true
    // Er rollt nichts und löst den Knopf nicht aus, auf dem er begann.
    event.preventDefault()
    const ms = event.timeStamp - now.last.at
    if (ms > 0) now.speed = (inward(edge, dx) - inward(edge, now.last.x - now.x)) / ms
    now.last = { x: finger.clientX, at: event.timeStamp }
    pull.value = { edge, amount: progress(inward(edge, dx), now.inside) }
  }
  function release(): void {
    const done = swipe
    cancel()
    if (!done?.edge || !done.going) return
    const { edge, last, x, speed, inside } = done
    if (counts(inward(edge, last.x - x), speed, inside)) ways[edge]()?.()
  }

  if (fromHomeScreen()) {
    useDomEvent('document', 'touchstart', start, { passive: true })
    useDomEvent('document', 'touchmove', move, { passive: false })
    // Lieferte iOS die Geste doch selbst, ist der Schritt damit getan.
    useDomEvent('window', 'popstate', cancel)
    onScopeDispose(cancel)
  }
  return pull
}
