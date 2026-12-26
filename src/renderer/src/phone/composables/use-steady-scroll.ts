/**
 * Hält die Leseposition, wenn in einer offenen Ansicht etwas nachkommt (remote-control/214): Was oben im Blick steht,
 * bleibt an seinem Platz, auch wenn darüber etwas dazukommt. Wer am Anfang steht, bleibt am Anfang. Von mehreren Zeilen
 * zählt die mittlere: Eine einzelne, die in der Liste wandert, zieht den Blick nicht mit.
 */
import { nextTick, watch, type WatchSource } from 'vue'

/** Was gerade zu sehen ist: Zeilen, sonst ganze Abschnitte. */
function inSight(box: HTMLElement): Element[] {
  const { top, bottom } = box.getBoundingClientRect()
  const visible = (item: Element): boolean => {
    const at = item.getBoundingClientRect()
    return at.bottom > top && at.top < bottom
  }
  const rows = [...box.querySelectorAll('li')].filter(visible)
  return rows.length ? rows : [...box.children].filter(visible)
}

export function useSteadyScroll(boxOf: () => HTMLElement | undefined, changing: WatchSource): void {
  watch(changing, async () => {
    const box = boxOf()
    if (!box || box.scrollTop <= 0) return
    const before = inSight(box).map((item) => ({ item, top: item.getBoundingClientRect().top }))
    await nextTick()
    const shifts = before
      .filter(({ item }) => item.isConnected)
      .map(({ item, top }) => item.getBoundingClientRect().top - top)
      .toSorted((a, b) => a - b)
    box.scrollTop += shifts[Math.floor(shifts.length / 2)] ?? 0
  })
}
