/**
 * Hält den Verlauf am Ende, wie am Handy und am Rechner gleich: Wer einen Chat öffnet oder schreibt, steht unten. Wächst danach der
 * Verlauf, der Composer oder die Tastatur, bleibt das Ende im Blick. Wer weiter oben liest, bleibt dort.
 */
import { nextTick, onScopeDispose, ref, watch, type Ref, type WatchSource } from 'vue'

/** `swap`: Der Inhalt wechselt, etwa zum Clickdummy und zurück; dann springt nichts. */
export function useEnd(find: () => HTMLElement | null | undefined, jump: WatchSource[], swap: WatchSource): { away: Ref<boolean>; toEnd: () => void } {
  /** Das Ende ist nicht zu sehen; dann führt ein Knopf dorthin. */
  const away = ref(false)
  let box: HTMLElement | undefined
  let atEnd = true
  const toEnd = () => box?.scrollTo({ top: box.scrollHeight })
  const sizes = new ResizeObserver(() => atEnd && toEnd())
  let last = 0
  /** Nur wer selbst nach oben rollt, verlässt das Ende; wächst der Inhalt währenddessen, zählt das nicht. */
  const read = () => {
    if (!box) return
    const top = box.scrollTop
    if (top + box.clientHeight > box.scrollHeight - 24) atEnd = true
    else if (top < last - 2) atEnd = false
    last = top
    away.value = !atEnd
  }
  function attach(go: boolean): void {
    box?.removeEventListener('scroll', read)
    sizes.disconnect()
    box = find() ?? undefined
    if (!box) return
    atEnd = go
    away.value = false
    last = 0
    if (go) toEnd()
    sizes.observe(box)
    for (const part of box.children) sizes.observe(part)
    box.addEventListener('scroll', read, { passive: true })
    if (!go) read()
  }
  watch(jump, () => void nextTick(() => attach(true)), { immediate: true, flush: 'post' })
  watch(swap, () => void nextTick(() => attach(false)), { flush: 'post' })
  onScopeDispose(() => sizes.disconnect())
  return {
    away,
    toEnd: () => {
      atEnd = true
      away.value = false
      toEnd()
    }
  }
}
