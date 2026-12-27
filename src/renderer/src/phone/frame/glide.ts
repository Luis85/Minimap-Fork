/**
 * Lässt den Rahmen in einem Zug zu seiner neuen Höhe gleiten, so schnell wie die Tastatur von iOS (remote-control/219).
 * Beim Antippen gilt die neue Höhe selbst sofort (`atOnce: false`), denn Safari entscheidet noch im selben Moment, ob es
 * die Seite verschiebt. Die Bewegung beginnt dann erst vor dem nächsten Bild; zu sehen ist die neue Höhe vorher nie.
 */

/** Dauer und Verlauf der Tastatur von iOS. */
export const KEYBOARD_TIMING = { duration: 250, easing: 'cubic-bezier(0.38, 0.7, 0.125, 1)' }

export const moves = (): boolean => !matchMedia('(prefers-reduced-motion: reduce)').matches

/** Der Rahmen und der Teil darin, an dessen Unterkante das Eingabefeld steht; darunter liegt nur die Navigation. */
export interface Moved {
  frame: HTMLElement | null
  panes: HTMLElement | null
}

export function glider(moved: () => Moved) {
  let running: Animation | undefined
  let next: number | undefined
  /** Was zuletzt zu sehen war, solange die Bewegung noch nicht begann. */
  let from: { height: number; edge: number } | undefined

  function stop(): void {
    if (next !== undefined) cancelAnimationFrame(next)
    next = from = undefined
    running?.cancel()
    running = undefined
  }
  function begin(): void {
    const { frame, panes } = moved()
    const seen = from
    stop()
    if (!frame || !panes || !seen) return
    // Erst bewegen, dann messen: In der neuen, größeren Höhe verlöre der Verlauf für ein Bild seine Stelle.
    const move = (height: number): Animation => frame.animate([{ height: `${height}px`, offset: 0 }], KEYBOARD_TIMING)
    running = move(seen.height)
    // Auch die Navigation kommt oder geht dabei: Zählt nur die Unterkante, springt das Eingabefeld nicht um ihre Höhe.
    const shift = seen.edge - panes.getBoundingClientRect().bottom
    if (Math.abs(shift) < 1) return
    running.cancel()
    running = move(seen.height + shift)
  }
  /** Führt `change` aus und gleitet dorthin; eine laufende Bewegung geht von dort weiter, wo sie gerade ist. */
  function to(change: () => void, atOnce: boolean): void {
    const { frame, panes } = moved()
    if (frame && panes && moves()) {
      const seen = from ?? { height: frame.getBoundingClientRect().height, edge: panes.getBoundingClientRect().bottom }
      stop()
      from = seen
    } else stop()
    change()
    if (!from) return
    if (atOnce) begin()
    else next = requestAnimationFrame(begin)
  }
  return { to, stop }
}
