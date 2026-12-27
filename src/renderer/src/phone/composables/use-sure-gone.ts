/**
 * Wann etwas Geöffnetes als fort gilt (remote-control/154, 155): erst, wenn es auch beim zweiten Lesen fehlt. Startet die
 * App am Rechner gerade neu, geht sein Projekt oft erst nach dem ersten Lesen wieder auf.
 */
import { onScopeDispose } from 'vue'

/** So lange nach dem ersten „gibt es nicht“ fragt das Handy noch einmal. */
export const SURE_MS = 2_000

/** `again` liest noch einmal; `gone` verlässt die Ansicht. Nach jedem Lesen ruft der Leser `missing` oder `found`. */
export function useSureGone(gone: () => void, again: () => unknown) {
  let asking: ReturnType<typeof setTimeout> | undefined
  /** Schon einmal fehlte es, und seitdem verging `SURE_MS`. */
  let sure = false
  function missing(): void {
    if (sure) return gone()
    asking ??= setTimeout(() => {
      sure = true
      again()
    }, SURE_MS)
  }
  function found(): void {
    clearTimeout(asking)
    asking = undefined
    sure = false
  }
  onScopeDispose(() => clearTimeout(asking))
  return { missing, found }
}
