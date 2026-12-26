/**
 * Die Leseposition einer geöffneten Ansicht (remote-control/201): Wer zurückgeht und wieder vor, liest dort weiter. Sie
 * gehört zur Stelle im Verlauf (`use-route.ts`) und lebt nur im Speicher der Seite.
 */
import { inject, onBeforeUnmount, onMounted, provide, type InjectionKey, type Ref } from 'vue'
import { isAtEnd } from '../../sessions/reading'

/** Der Platz für die Position einer Stelle. */
export interface ScrollPlace {
  top?: number | undefined
}
const placeKey: InjectionKey<ScrollPlace> = Symbol('scrollPlace')

/** So lange darf der Inhalt auf sich warten lassen; danach bleibt es, wo es ist. */
const LATEST_MS = 5000

/** Für die Ansicht einer Stelle (`ViewPlace.vue`). */
export const provideScrollPlace = (place: ScrollPlace): void => provide(placeKey, place)

/** Für das, was in ihr rollt. `follows`: Wer unten liest, folgt dem Ende; das ist keine Stelle zum Merken. */
export function useKeptScroll(box: Readonly<Ref<HTMLElement | null>>, follows: () => boolean): () => void {
  const place = inject(placeKey, undefined)
  /** Wohin es noch geht: Der Inhalt kommt oft erst nach der Ansicht. */
  let wanted = place?.top
  let timer: ReturnType<typeof setTimeout> | undefined
  const observer = new MutationObserver(restore)

  function settled(): void {
    wanted = undefined
    clearTimeout(timer)
    observer.disconnect()
  }
  function restore(): void {
    const element = box.value
    if (!element || wanted === undefined) return
    element.scrollTop = wanted
    if (element.scrollTop >= wanted - 1) settled()
  }
  onMounted(() => {
    if (!box.value || wanted === undefined) return
    observer.observe(box.value, { childList: true, subtree: true, characterData: true })
    timer = setTimeout(settled, LATEST_MS)
    // Wer selbst rollt, bestimmt selbst.
    for (const type of ['touchstart', 'wheel']) box.value.addEventListener(type, settled, { once: true, passive: true })
    restore()
  })
  onBeforeUnmount(settled)

  return () => {
    const element = box.value
    if (!place || !element || wanted !== undefined) return
    place.top = follows() && isAtEnd(element) ? undefined : element.scrollTop
  }
}
