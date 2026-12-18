/**
 * Sofort speichern auf der Seite „Einstellungen“ (app-rahmen/84, Entscheidung 4; Critique Runde 2, F1 und F28): eine
 * Frist für alle Abschnitte. `soon` schreibt nach der Frist, `flush` sofort, `cancel` verwirft. Wer den Abschnitt
 * verlässt, hängt ihn aus: Eine wartende Änderung schreibt dann sofort, statt verloren zu gehen.
 */
import { onBeforeUnmount } from 'vue'

/** Die Frist nach der letzten Eingabe, für alle Abschnitte gleich. */
export const SAVE_DELAY_MS = 300

export interface SaveSoon {
  soon(): void
  flush(): void
  cancel(): void
}

export function useSaveSoon(write: () => void): SaveSoon {
  let timer: ReturnType<typeof setTimeout> | undefined
  function flush(): void {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    write()
  }
  function soon(): void {
    clearTimeout(timer)
    timer = setTimeout(flush, SAVE_DELAY_MS)
  }
  function cancel(): void {
    clearTimeout(timer)
    timer = undefined
  }
  onBeforeUnmount(flush)
  return { soon, flush, cancel }
}
