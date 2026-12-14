import { onBeforeUnmount, onMounted, watch, type Ref, type WatchSource } from 'vue'

/**
 * Ein leiser Hinweis hinter einem Titel, der nur steht, wenn er ganz in die Zeile passt
 * (app-rahmen/73, Clickdummy: „Feature › Ticket nur, wenn es in die Zeile passt; sonst
 * entfällt es ganz“). Gemessen wird mit dem Hinweis: Läuft der Titel dann über, bekommt der
 * Hinweis `hidden`. Neu gemessen wird, wenn sich der Text ändert und wenn der Titel seine
 * Breite ändert; Zeigen, Messen und Verbergen geschehen in einem Zug, ohne Flackern.
 */
export function useHintFit(
  title: Readonly<Ref<HTMLElement | null | undefined>>,
  hint: Readonly<Ref<HTMLElement | null | undefined>>,
  text: WatchSource
): void {
  function fit(): void {
    const box = title.value
    const shown = hint.value
    if (!box || !shown) return
    shown.hidden = false
    shown.hidden = box.scrollWidth > box.clientWidth
  }

  let observer: ResizeObserver | undefined
  watch(text, fit, { flush: 'post' })
  onMounted(() => {
    fit()
    if (typeof ResizeObserver === 'undefined' || !title.value) return
    observer = new ResizeObserver(fit)
    observer.observe(title.value)
  })
  onBeforeUnmount(() => observer?.disconnect())
}
