/** Vor und zurück (225). Im Prototyp auch ohne Installation per Touch prüfbar. */
import { back, forward, here } from './store'

export function useSwipe(closeSheet?: () => void) {
  let start: Touch | undefined
  let scroll: HTMLElement | null
  let direction = 0
  let began = 0
  let edge = false
  let suppress = false

  function begin(event: TouchEvent) {
    start = undefined
    direction = 0
    suppress = false
    const finger = event.touches[0]
    const target = event.target
    if (!finger || event.touches.length !== 1 || !(target instanceof Element)) return
    if (window.getSelection()?.toString() || (window.visualViewport?.scale ?? 1) > 1) return
    if (target.closest('input,textarea,select,[role="slider"],[role="switch"],[popover]')) return
    // Ein offenes Blatt behandelt den Wisch selbst. Die Ansicht darunter bleibt stehen.
    if (!closeSheet && target.closest('dialog')) return
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
    edge = Math.min(finger.clientX - bounds.left, bounds.right - finger.clientX) < 24
    if (!closeSheet && !edge && (here.value.view === 'C2' || target.closest('[data-terminal]'))) return
    scroll = target.closest('.overflow-x-auto')
    began = event.timeStamp
    start = finger
  }

  function move(event: TouchEvent) {
    const finger = event.touches[0]
    if (!start || !finger || event.touches.length !== 1 || event.defaultPrevented) {
      start = undefined
      return
    }
    const dx = finger.clientX - start.clientX
    const dy = finger.clientY - start.clientY
    if (!direction && Math.hypot(dx, dy) >= 8) {
      const rolls = scroll && (dx > 0 ? scroll.scrollLeft > 0 : scroll.scrollWidth > scroll.scrollLeft + scroll.clientWidth + 1)
      if (
        (closeSheet && dx < 0) ||
        Math.abs(dx) < Math.abs(dy) * (edge ? 1.5 : 2) ||
        (!edge && rolls) ||
        window.getSelection()?.toString()
      ) {
        start = undefined
        return
      }
      direction = Math.sign(dx)
    }
    if (direction && event.cancelable) event.preventDefault()
  }

  function end(event: TouchEvent) {
    const finger = event.changedTouches[0]
    if (!start || !direction || !finger) return
    const length = (finger.clientX - start.clientX) * direction
    const fast = length / Math.max(1, event.timeStamp - began) >= 0.5
    const needed = edge ? (fast ? 28 : 72) : fast ? 48 : 104
    if (length >= needed) {
      suppress = true
      if (closeSheet) closeSheet()
      else if (direction > 0) back()
      else forward()
    }
    start = undefined
  }

  return {
    touchstart: begin,
    touchmove: move,
    touchend: end,
    touchcancel: () => (start = undefined),
    clickCapture: (event: MouseEvent) => {
      if (suppress && event.detail) event.stopPropagation()
      suppress = false
    }
  }
}
