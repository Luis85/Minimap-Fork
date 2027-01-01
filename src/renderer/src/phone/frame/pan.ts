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

/** Hier bewegt der Finger die Fläche selbst: Zurück und Vor beginnen nur am Rand. */
const isCanvas = (element: Element): boolean => element.closest('[data-canvas]') !== null

/** Die Schreibmarke oder ein Regler folgt dem Finger. */
const isAdjusting = (element: Element): boolean =>
  element instanceof HTMLInputElement && element.type === 'range'
    ? true
    : element.matches('input, textarea, [contenteditable]') && element === document.activeElement

/** Ob etwas unter dem Finger seitlich mitgehen kann, wenn er von `from` her zieht. */
function hasRoom(target: Element, from: 'left' | 'right'): boolean {
  for (let element: Element | null = target; element && element !== document.body; element = element.parentElement) {
    const { scrollLeft, scrollWidth, clientWidth } = element
    if (scrollWidth <= clientWidth || !ROLLS.test(getComputedStyle(element).overflowX)) continue
    // Ein Rest unter einem Pixel ist kein Weg mehr.
    if (from === 'left' ? scrollLeft >= 1 : scrollWidth - clientWidth - scrollLeft >= 1) return true
  }
  return false
}

/** Ob ein Wisch mitten im Inhalt frei ist, die Ansicht zu wechseln (remote-control/225). */
export const isFree = (target: Element, from: 'left' | 'right'): boolean =>
  !isCanvas(target) && !isAdjusting(target) && !hasRoom(target, from)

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
