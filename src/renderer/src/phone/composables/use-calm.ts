/**
 * Wartet, bis der Nutzer nichts in der Hand hat (remote-control/354): Solange ein Finger auf der Seite liegt, sie rollt,
 * eine Zeile gezogen wird oder ein Menü offen ist, ordnet ein neuer Stand nichts um. So trifft ein Tipp die Zeile, die
 * beim Aufsetzen darunter lag.
 */
import { onScopeDispose } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { COAST_MS } from './use-finger'

/** Hebt ein Finger ab, ohne dass die Seite davon erfährt, gilt er danach als weg. */
const LOST_MS = 10_000

export function useCalm(): () => Promise<void> {
  let down = false
  let moved = -Infinity
  let disposed = false
  const now = (): number => performance.now()
  const noting = { capture: true, passive: true }
  const touch = (event: TouchEvent): void => {
    down = event.touches.length > 0
    moved = now()
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
    useDomEvent('document', type, touch, noting)
  // Die Maus zieht am Griff; für Finger gelten die Berührungen, denn beim Rollen endet ihr Zeiger früher.
  useDomEvent('document', 'pointerdown', ({ pointerType }) => {
    if (pointerType !== 'mouse') return
    down = true
    moved = now()
  })
  useDomEvent('document', 'pointerup', ({ pointerType }) => {
    if (pointerType !== 'mouse') return
    down = false
    moved = now()
  })
  useDomEvent('document', 'scroll', () => void (moved = now()), noting)
  onScopeDispose(() => void (disposed = true))

  const busy = (): boolean => {
    const quiet = now() - moved
    return quiet < COAST_MS || (down && quiet < LOST_MS) || !!document.querySelector('[role="menu"]')
  }
  return async () => {
    while (!disposed && busy()) await new Promise((resolve) => setTimeout(resolve, COAST_MS))
  }
}
