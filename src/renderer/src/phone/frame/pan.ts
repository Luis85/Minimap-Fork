/**
 * Ob ein Wisch etwas zu rollen hat (remote-control/74). Neben der offenen Tastatur verschiebt Safari sonst die ganze
 * Seite, auch wenn sie nicht rollen soll.
 */
const ROLLS = /auto|scroll/

/** Im Feld ist Text markiert: Der Wisch zieht an der Auswahl. */
export const isSelecting = (element: Element): boolean =>
  element instanceof HTMLTextAreaElement && element.selectionStart !== element.selectionEnd

/** Hier zieht der Finger etwas an eine andere Stelle; nichts anderes nimmt den Wisch an. */
export const isGrip = (element: Element): boolean => element.closest('[data-grip]') !== null

export function canPan(target: EventTarget | null): boolean {
  let element = target instanceof Element ? target : null
  if (element && isSelecting(element)) return true
  for (; element && element !== document.body; element = element.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(element)
    if (ROLLS.test(overflowY) && element.scrollHeight > element.clientHeight) return true
    if (ROLLS.test(overflowX) && element.scrollWidth > element.clientWidth) return true
  }
  return false
}
