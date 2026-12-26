/**
 * Vor und Zurück mit einem Wisch vom Rand (remote-control/201). Nur vom Home-Bildschirm eines iPhones oder iPads: Dort
 * fehlt die Geste, in Safari und auf Android liefern Browser und System sie selbst, und zwei gingen zwei Schritte.
 */
import { onScopeDispose, shallowRef, type Ref } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { counts, edgeAt, inward, isSwipe, progress, type Edge } from '../frame/edge-swipe'
import { isGrip, isSelecting } from '../frame/pan'
import { fromHomeScreen } from '../frame/status-bar'

/** Was beim Ziehen zu sehen ist. */
export interface Pull {
  edge: Edge
  /** 0 bis 1; mit 1 gilt der Wisch. */
  amount: number
}

interface Swipe {
  edge: Edge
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
    const selected = isSelecting(target) || getSelection()?.isCollapsed === false
    if (!edge || zoomed || selected || isGrip(target) || !ways[edge]()) return
    const { identifier: id, clientX: x, clientY: y } = finger
    swipe = { edge, id, x, y, going: false, last: { x, at: event.timeStamp }, speed: 0, end: new AbortController() }
    // Am Element selbst: Nimmt ein neuer Stand es weg, kommt sein Ende nicht mehr beim Dokument an.
    const { signal } = swipe.end
    target.addEventListener('touchend', release, { signal })
    target.addEventListener('touchcancel', cancel, { signal })
  }
  function move(event: TouchEvent): void {
    const now = swipe
    if (!now) return
    const finger = [...event.touches].find(({ identifier }) => identifier === now.id)
    // Rollt der Browser schon, ist es sein Wisch.
    if (!finger || event.touches.length > 1 || !event.cancelable) return cancel()
    const dx = finger.clientX - now.x
    const going = now.going || isSwipe(now.edge, dx, finger.clientY - now.y)
    if (going === undefined) return
    if (!going) return cancel()
    now.going = true
    event.preventDefault()
    const ms = event.timeStamp - now.last.at
    if (ms > 0) now.speed = (inward(now.edge, dx) - inward(now.edge, now.last.x - now.x)) / ms
    now.last = { x: finger.clientX, at: event.timeStamp }
    pull.value = { edge: now.edge, amount: progress(inward(now.edge, dx)) }
  }
  function release(): void {
    const done = swipe
    cancel()
    if (done?.going && counts(inward(done.edge, done.last.x - done.x), done.speed)) ways[done.edge]()?.()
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
