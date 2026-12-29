/**
 * Merkt, wenn sich ein Lauf gar nicht mehr rührt (remote-control/445). Während ein Werkzeug
 * läuft oder eine Rückfrage offen ist, zählt die Stille nicht. Für die ganze Dauer gilt nur die Grenze aller Anbieter:
 * Nach 24 Stunden unterbricht `sessions/harness-runtime.ts` jeden Lauf.
 */
const QUIET_MS = 30 * 60 * 1000

/** `silent` höchstens einmal, nach `QUIET_MS` ohne `heard`; ist der Lauf dann `busy`, beginnt die Zeit von vorn. */
export function quietWatch(busy: () => boolean, silent: () => void) {
  const timer = setTimeout(() => (busy() ? timer.refresh() : silent()), QUIET_MS)
  timer.unref()
  return { heard: () => void timer.refresh(), end: () => clearTimeout(timer) }
}
