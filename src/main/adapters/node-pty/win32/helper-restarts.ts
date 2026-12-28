const WINDOW_MS = 5 * 60_000
const MAX_RESTARTS = 5

/**
 * Ein Budget für den ganzen Helfer. Auch ein erst mit dem nächsten Terminal
 * versuchter Neustart zählt zu seinem tatsächlichen Zeitpunkt. Ist das Budget
 * beim Absturz erschöpft, geht es mit „Neu verbinden“ oder nach fünf Minuten
 * auf ausdrücklichen Start ohne Fenster weiter (E390).
 */
export function helperRestarts() {
  let first = true
  let attempts: number[] = []
  let blockedAt: number | undefined

  function recent(now: number): number[] {
    return attempts.filter((at) => now - at < WINDOW_MS)
  }

  return {
    get blocked() {
      return blockedAt !== undefined
    },
    /** Während des einen Versuchs bleibt die Sperre bis zur ersten gestarteten PTY bestehen. */
    allows(now: number, windowlessStart: boolean, running: boolean): boolean {
      return blockedAt === undefined || (windowlessStart && !running && now - blockedAt >= WINDOW_MS)
    },
    starting(now: number): void {
      if (!first) attempts = [...recent(now), now]
      first = false
    },
    lost(now: number): void {
      if (blockedAt !== undefined || recent(now).length >= MAX_RESTARTS) blockedAt = now
    },
    reset(stage: 'before-start' | 'started'): void {
      first = stage === 'before-start'
      attempts = []
      blockedAt = undefined
    }
  }
}
