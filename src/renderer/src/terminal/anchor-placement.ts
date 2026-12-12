/**
 * Rückfall für Menüs und Popover an einem Knopf ohne CSS Anchor Positioning
 * (Safari vor 27, WebKitGTK): `anchor()` und `anchor-name` gelten nur mit
 * Unterstützung, sonst setzt dieser Helfer die Position in px. Mit Unterstützung
 * bleibt sie dem CSS überlassen. Jede Stelle, die `anchor()` nutzt, ruft ihn auf
 * (`tests/lint/anker-mit-rueckfall.test.ts` prüft das).
 */

/** Abstand zwischen Knopf und Menü, wie `margin` im CSS. */
const GAP = 4

interface AnchorPlacement {
  /** Bündig mit der linken oder der rechten Kante des Knopfs. */
  align: 'start' | 'end'
  /** Versatz der Kante nach außen in px (das Statusmenü rückt 6px nach links). */
  inset?: number
  side?: 'top' | 'bottom'
  matchWidth?: boolean
}

/** Kennt der Browser `anchor-name`? */
function supportsAnchorPositioning(): boolean {
  return CSS.supports('anchor-name', '--a') && CSS.supports('position-area', 'bottom')
}

/**
 * Setzt `box` ohne Anker unter `anchor`, oder darüber, wenn unten kein Platz ist.
 * `box` ist `position: fixed`, so dass die Werte sich auf das Fenster beziehen.
 */
export function placeWithoutAnchor(
  box: HTMLElement | null | undefined,
  anchor: HTMLElement | null | undefined,
  placement: AnchorPlacement
): void {
  if (supportsAnchorPositioning()) return
  const anchorRect = anchor?.getBoundingClientRect()
  if (!box || !anchorRect) return
  const viewportWidth = document.documentElement.clientWidth
  if (box.classList.contains('anchor-fallback')) {
    box.style.maxHeight = ''
    box.style.maxWidth = ''
    box.classList.remove('anchor-constrained')
  }
  box.classList.add('anchor-fallback')
  if (placement.matchWidth) box.style.width = Math.min(anchorRect.width, viewportWidth) + 'px'
  if (box.getBoundingClientRect().width > viewportWidth) {
    box.style.maxWidth = viewportWidth + 'px'
    box.classList.add('anchor-constrained')
  }
  const { height, width } = box.getBoundingClientRect()
  verticalPosition(box, anchorRect, height, placement.side)
  const maxOffset = Math.max(0, viewportWidth - width)
  if (placement.align === 'end') {
    box.style.right = Math.max(0, Math.min(viewportWidth - anchorRect.right, maxOffset)) + 'px'
  } else {
    const left = anchorRect.left - (placement.inset ?? 0)
    box.style.left = Math.max(0, Math.min(left, maxOffset)) + 'px'
  }
}

function verticalPosition(box: HTMLElement, anchorRect: DOMRect, height: number, side: AnchorPlacement['side']) {
  const above = Math.max(0, Math.min(window.innerHeight, anchorRect.top) - 2 * GAP)
  const below = Math.max(0, window.innerHeight - Math.max(0, anchorRect.bottom) - 2 * GAP)
  const upwards = side === 'top' ? height <= above || above > below : height > below && above > below
  const space = upwards ? above : below
  if (height > space) box.style.maxHeight = space + 'px'
  const top = upwards
    ? Math.min(window.innerHeight, anchorRect.top) - GAP - Math.min(space, height)
    : anchorRect.bottom + GAP
  box.style.top = Math.max(GAP, top) + 'px'
}
