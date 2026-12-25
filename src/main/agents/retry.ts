/**
 * Von selbst bald noch einmal fragen (AGENT-N2): Was gerade nicht festzustellen war, etwa während eines Commits, fragt
 * die Laufzeit in wachsenden Abständen erneut, höchstens eine gute halbe Stunde lang. Danach wartet sie auf das nächste
 * Ereignis, damit ein liegen gebliebenes `.git/index.lock` sie nicht für immer beschäftigt.
 */
const FIRST_MS = 1_000
const LONGEST_MS = 30_000
const ATTEMPTS = 70

export interface Retry {
  /** Fragt bald erneut; steht schon ein Termin fest oder sind die Versuche verbraucht, ändert sich nichts. */
  later(): void
  /** Die Frage ist beantwortet, oder es gibt ein neues Ereignis: Die Versuche zählen wieder von vorn. */
  reset(): void
  /** Kein Termin mehr, bis zum nächsten `later`. */
  stop(): void
}

export function createRetry(run: () => void): Retry {
  let attempts = 0
  let timer: NodeJS.Timeout | undefined
  return {
    later() {
      if (timer || attempts >= ATTEMPTS) return
      timer = setTimeout(
        () => {
          timer = undefined
          run()
        },
        Math.min(FIRST_MS * 2 ** attempts++, LONGEST_MS)
      )
      timer.unref()
    },
    reset() {
      attempts = 0
    },
    stop() {
      clearTimeout(timer)
      timer = undefined
      attempts = 0
    }
  }
}
