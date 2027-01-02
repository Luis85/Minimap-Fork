/**
 * Hält den Verlauf am Ende, wie am Handy und am Rechner gleich: Wer einen Chat öffnet oder schreibt, steht unten. Wächst danach der
 * Verlauf, der Composer oder die Tastatur, bleibt das Ende im Blick. Wer weiter oben liest, bleibt dort.
 */
import { nextTick, onScopeDispose, watch, type WatchSource } from 'vue'

export function useEnd(find: () => HTMLElement | null | undefined, jump: WatchSource[]): void {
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
  }
  function attach(): void {
    box?.removeEventListener('scroll', read)
    sizes.disconnect()
    box = find() ?? undefined
    if (!box) return
    atEnd = true
    last = 0
    toEnd()
    sizes.observe(box)
    for (const part of box.children) sizes.observe(part)
    box.addEventListener('scroll', read, { passive: true })
  }
  watch(jump, () => void nextTick(attach), { immediate: true, flush: 'post' })
  onScopeDispose(() => sizes.disconnect())
}
