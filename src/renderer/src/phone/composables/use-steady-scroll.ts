/**
 * Hält die Leseposition, wenn in einer offenen Ansicht etwas nachkommt (remote-control/214): Was oben im Blick steht,
 * bleibt an seinem Platz, auch wenn darüber etwas dazukommt. Wer am Anfang steht, bleibt am Anfang.
 */
import { nextTick, watch, type WatchSource } from 'vue'

export function useSteadyScroll(boxOf: () => HTMLElement | undefined, changing: WatchSource): void {
  watch(changing, async () => {
    const box = boxOf()
    if (!box || box.scrollTop <= 0) return
    const { top } = box.getBoundingClientRect()
    const seen = [...box.children].find((child) => child.getBoundingClientRect().bottom > top)
    if (!seen) return
    const before = seen.getBoundingClientRect().top
    await nextTick()
    if (seen.isConnected) box.scrollTop += seen.getBoundingClientRect().top - before
  })
}
