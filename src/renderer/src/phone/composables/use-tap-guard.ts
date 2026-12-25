/**
 * Schutz vor einem Tipper, der etwas anderem galt (remote-control/28): Freigabe und „Unterbrechen“ erscheinen von selbst
 * genau dort, wo gerade noch „Senden“ stand. Was eben erst erschien, nimmt darum noch nichts an.
 */
import { watch } from 'vue'

/** So lange nach dem Erscheinen gilt ein Tipper nicht; ein Doppeltipper dauert höchstens etwa 300 ms. */
export const GUARD_MS = 600

/** `appeared`: Wechselt der Wert, beginnt die Zeit neu. Ohne Angabe zählt sie, seit es die Komponente gibt. */
export function useTapGuard(appeared: () => unknown = () => undefined): (act: () => void) => void {
  let since = 0
  watch(appeared, () => (since = performance.now()), { immediate: true, flush: 'post' })
  return (act) => {
    if (performance.now() - since >= GUARD_MS) act()
  }
}
