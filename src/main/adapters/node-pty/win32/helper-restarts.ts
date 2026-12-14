const WINDOW_MS = 5 * 60_000
const MAX_RESTARTS = 5

/**
 * Ein Budget für alle Helfer zusammen (technik/204). Der erste Start eines jeden
 * Platzes ist kein Neustart. Auch ein erst mit dem nächsten Terminal versuchter
 * Neustart zählt zu seinem tatsächlichen Zeitpunkt. Ist das Budget beim Absturz
 * erschöpft, öffnet nur „Neu verbinden“ die Sperre wieder.
 */
export function helperRestarts() {
  /** Plätze, die schon einmal gestartet sind. */
  const started = new Set<number>()
  let attempts: number[] = []
  let blocked = false

  function recent(now: number): number[] {
    return attempts.filter((at) => now - at < WINDOW_MS)
  }

  return {
    get blocked() {
      return blocked
    },
    starting(now: number, slot = 0): void {
      if (started.has(slot)) attempts = [...recent(now), now]
      started.add(slot)
    },
    lost(now: number): void {
      blocked = recent(now).length >= MAX_RESTARTS
    },
    reset(): void {
      started.clear()
      attempts = []
      blocked = false
    }
  }
}
