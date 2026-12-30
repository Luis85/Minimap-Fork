/**
 * Meldet, bis wohin ein Verlauf zu sehen war (remote-control/294), am Rechner wie am Handy: Sein Ende steht im Bild, und die
 * Seite ist im Vordergrund. Solange der Agent schreibt, wartet die Meldung auf sein Ende; wer vorher geht, hat bis dahin
 * gelesen.
 */
import { onBeforeUnmount, watch } from 'vue'
import { useDomEvent } from './use-dom-event'

/** So lange muss das Ende stehen: Beim Öffnen rollt der Verlauf erst noch an seine Stelle. */
const HOLD_MS = 400
/** So oft sieht ein verdeckter Verlauf nach, solange unten Neues steht: Dass er wieder frei ist, meldet niemand. */
const AGAIN_MS = 1000

interface Shown {
  /** Die Nummer des letzten Ereignisses, das hier steht; fehlt, solange der Stand nicht frisch ist. */
  sequence: () => number | undefined
  /** Das Ende ist im Bild und von nichts verdeckt. */
  atEnd: () => boolean
  /** Der Agent schreibt gerade. */
  writes: () => boolean
  /** Ob ihn wirklich jemand vor sich hat; am Handy genügt die offene Seite. */
  inFront?: () => boolean
}

/** Das Fenster hat den Fokus, und nichts liegt über dem unteren Rand: Felder und Seiten verdecken Chats, ohne sie zu schließen. */
export function isInFront(box: HTMLElement | null | undefined): boolean {
  if (!box?.clientHeight || !document.hasFocus()) return false
  const { left, width, bottom } = box.getBoundingClientRect()
  return box.contains(document.elementFromPoint(left + width / 2, bottom - 4))
}

export function useEndSeen(
  { sequence, atEnd, writes, inFront = () => true }: Shown,
  tell: (sequence: number) => void
): void {
  let told = -1
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Was das Bild zuletzt lange genug zeigte. */
  let held: number | undefined

  function send(): void {
    if (held === undefined || held <= told) return
    told = held
    tell(held)
  }
  const shows = (): boolean => !document.hidden && sequence() !== undefined && atEnd()
  function look(): void {
    if (!shows()) {
      clearTimeout(timer)
      timer = undefined
    } else timer ??= setTimeout(keep, HOLD_MS)
  }
  function keep(): void {
    timer = undefined
    if (!shows()) return
    if (!inFront()) {
      if (sequence()! > told) timer = setTimeout(keep, AGAIN_MS)
      return
    }
    held = sequence()
    if (!writes()) send()
  }
  watch([sequence, atEnd, writes], look, { immediate: true, flush: 'post' })
  function leave(): void {
    clearTimeout(timer)
    timer = undefined
    send()
  }
  useDomEvent('document', 'visibilitychange', () => (document.hidden ? leave() : look()))
  onBeforeUnmount(leave)
}
