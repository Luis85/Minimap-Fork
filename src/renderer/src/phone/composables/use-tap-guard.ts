/**
 * Schutz vor einem Tipper, der etwas anderem galt (remote-control/28): Freigabe und „Unterbrechen“ erscheinen von selbst
 * genau dort, wo gerade noch „Senden“ stand. Was eben erst erschien, nimmt darum noch nichts an und sieht so aus.
 */
import { onScopeDispose, ref, watch, type Ref } from 'vue'

/** So lange nach dem Erscheinen gilt ein Tipper nicht; ein Doppeltipper dauert höchstens etwa 300 ms. */
export const GUARD_MS = 600

/**
 * `true`, solange der Knopf noch nichts annimmt. `appeared`: Wechselt der Wert, beginnt die Zeit neu. Ohne Angabe zählt
 * sie, seit es die Komponente gibt. `ms`: wie lange, gefragt beim Erscheinen.
 */
export function useTapGuard(
  appeared: () => unknown = () => undefined,
  ms: () => number = () => GUARD_MS
): Readonly<Ref<boolean>> {
  const waiting = ref(true)
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    appeared,
    () => {
      const left = ms()
      waiting.value = left > 0
      clearTimeout(timer)
      if (left > 0) timer = setTimeout(() => (waiting.value = false), left)
    },
    { immediate: true, flush: 'sync' }
  )
  onScopeDispose(() => clearTimeout(timer))
  return waiting
}
