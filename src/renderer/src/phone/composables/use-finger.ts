/**
 * Ob gerade ein Finger rollt oder der Schwung danach (remote-control/218). So lange setzt die Seite die Stelle nicht:
 * iOS bräche den Schwung ab, und unter dem Finger spränge der Text.
 */
import { onBeforeUnmount } from 'vue'

/** So lange nach der letzten Bewegung gilt der Schwung als vorbei. */
export const COAST_MS = 150

/** `rested`: Danach steht der Inhalt wieder still. */
export function useFinger(rested: () => void) {
  let down = false
  let timer: ReturnType<typeof setTimeout> | undefined
  function still(): void {
    timer = undefined
    if (!down) rested()
  }
  function coast(): void {
    clearTimeout(timer)
    timer = setTimeout(still, COAST_MS)
  }
  const press = (): void => void (down = true)
  function lift(event: TouchEvent): void {
    down = event.touches.length > 0
    if (!down) coast()
  }
  onBeforeUnmount(() => clearTimeout(timer))
  return {
    /** Der Finger liegt auf, oder der Inhalt rollt noch von ihm. */
    rolls: (): boolean => down || timer !== undefined,
    /** Der Inhalt hat sich bewegt. */
    moved(): void {
      if (timer !== undefined) coast()
    },
    follow(box: HTMLElement): void {
      box.addEventListener('touchstart', press, { passive: true })
      for (const end of ['touchend', 'touchcancel'] as const) box.addEventListener(end, lift, { passive: true })
    },
    /** `box` ist weg; ein Finger darauf auch. */
    leave(box: HTMLElement): void {
      down = false
      box.removeEventListener('touchstart', press)
      for (const end of ['touchend', 'touchcancel'] as const) box.removeEventListener(end, lift)
    }
  }
}
