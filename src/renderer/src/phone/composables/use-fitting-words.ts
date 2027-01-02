/**
 * Lässt im Eingabefeld nur Wörter stehen, die ganz hineinpassen (remote-control/283). Wird es eng, bleibt von der letzten
 * Auswahl an nur ihr hervorgehobenes Zeichen; die Berechtigung steht vorn und behält ihr Wort am längsten.
 */
import { onBeforeUnmount, onMounted, type Ref } from 'vue'

function fit(row: HTMLElement): void {
  const differing = [...row.querySelectorAll<HTMLElement>('.choice.differs')]
  for (const one of differing) one.removeAttribute('data-tight')
  const words = () => [...row.querySelectorAll<HTMLElement>('.choice.differs:not([data-tight]) > .truncate')]
  const tight = () => row.scrollWidth > row.clientWidth || words().some((one) => one.scrollWidth > one.clientWidth)
  for (const one of differing.toReversed()) {
    if (!tight()) return
    one.setAttribute('data-tight', '')
  }
}

export function useFittingWords(box: Readonly<Ref<HTMLElement | null>>): void {
  const all = (): void => box.value?.querySelectorAll<HTMLElement>('.options, .place').forEach(fit)
  // Die Auswahlen kommen aus Slots: Ein neues Wort meldet hier nur das DOM. Attribute zählen nicht, `fit` setzt selbst eines.
  const words = new MutationObserver(all)
  const width = new ResizeObserver(all)
  onMounted(() => {
    if (!box.value) return
    words.observe(box.value, { childList: true, subtree: true, characterData: true })
    width.observe(box.value)
  })
  onBeforeUnmount(() => {
    words.disconnect()
    width.disconnect()
  })
}
