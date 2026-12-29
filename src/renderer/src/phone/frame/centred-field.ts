/**
 * Hält iOS davon ab, die Seite zu verschieben (remote-control/219). Beim Antippen merkt es sich, wo das Feld liegt, und
 * rückt es mit der Tastatur in die Mitte des freien Teils, auch wenn es längst darüber zu sehen ist. Am Gerät gemessen
 * waren das jedes Mal 120,7 px. Liegt das Feld in diesem Moment schon in der Mitte, gibt es nichts zu verschieben.
 */

/**
 * Stellt das Feld bis zum nächsten Bild in die Mitte von `height`; zu sehen ist das nie. Höher als die Mitte rückt iOS
 * keines, und eines außerhalb des freien Teils soll es weiter selbst ins Bild holen.
 */
export function centreField(field: Element | null, height: number): void {
  if (!(field instanceof HTMLElement)) return
  const { top, bottom } = field.getBoundingClientRect()
  const shift = height / 2 - (top + bottom) / 2
  if (shift >= 0 || bottom > height) return
  field.style.translate = `0 ${shift}px`
  requestAnimationFrame(() => (field.style.translate = ''))
}
