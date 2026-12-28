/**
 * Blendet einen neuen Stand weich über, statt zu springen (remote-control/354): Ein Abbild des alten liegt kurz darüber
 * und vergeht. Darunter steht der neue schon ganz da und nimmt jeden Tipp an. Eine View Transition des Browsers taugt
 * dafür nicht: Solange sie läuft, gehen Tipps in Chromium verloren.
 */
import { nextTick, watch, type WatchSource } from 'vue'

const FADE_MS = 180

/** `changing` ändert sich zugleich mit dem Inhalt von `boxOf`; angesehen wird es, bevor Vue ihn neu zeichnet. */
export function useCrossFade(boxOf: () => HTMLElement | undefined, changing: WatchSource): void {
  let last: HTMLElement | undefined
  watch(changing, async () => {
    const box = boxOf()
    if (!box?.parentElement || document.hidden || typeof box.animate !== 'function') return
    const { top, left, width, height } = box.getBoundingClientRect()
    const old = box.cloneNode(true) as HTMLElement
    const stand = box.scrollTop
    old.inert = true
    old.setAttribute('aria-hidden', 'true')
    Object.assign(old.style, {
      ...{ position: 'fixed', zIndex: '1', pointerEvents: 'none', background: 'var(--base)' },
      ...{ top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` }
    })
    last?.remove()
    last = old
    box.after(old)
    old.scrollTop = stand
    await nextTick()
    // Stand das Neue schon da, etwa nach dem Umstellen von Hand, vergeht nichts.
    if (old.innerHTML === box.innerHTML) return old.remove()
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' })
    setTimeout(() => old.remove(), FADE_MS)
  })
}
