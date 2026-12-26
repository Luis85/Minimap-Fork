/**
 * Von selbst bald noch einmal fragen (AGENT-N2, AGENT-35): Was gerade nicht festzustellen war, etwa während eines
 * Commits, fragt der Aufrufer in wachsenden Abständen erneut, höchstens alle 30 s. Nach einer guten halben Stunde endet
 * das (`createRetry`) oder geht seltener weiter, solange er nach jeder Absage `later` ruft (`createEndlessRetry`).
 */
const FIRST_MS = 1_000
const LONGEST_MS = 30_000
/** Eine gute halbe Stunde: Danach wartet, wer ohnehin geweckt wird, auf das nächste Ereignis. */
const HALF_HOUR = 70
const RARELY_MS = 5 * 60_000

export interface Retry {
  /** Fragt bald erneut; steht schon ein Termin fest oder sind die Versuche verbraucht, ändert sich nichts. */
  later(): void
  /**
   * Die Frage ist beantwortet, oder es gibt ein neues Ereignis: Die Versuche zählen wieder von vorn; stand nur noch ein
   * seltener Termin fest, kommt er jetzt bald.
   */
  reset(): void
  /** Kein Termin mehr, bis zum nächsten `later`. */
  stop(): void
  /** Steht bald ein Termin fest, nicht nur ein seltener? */
  isSoon(): boolean
}

/**
 * `attempts`: So oft fragt `later` höchstens; `Infinity` für den, den sonst nichts mehr weckt. `rarely`: In diesem
 * Abstand fragt es danach ohne Ende weiter.
 */
export function createRetry(run: () => void, attempts = HALF_HOUR, rarely?: number): Retry {
  let made = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const isRare = () => made > attempts

  function later(): void {
    if (timer || (made >= attempts && !rarely)) return
    const dense = Math.min(FIRST_MS * 2 ** made++, LONGEST_MS)
    timer = setTimeout(
      () => {
        timer = undefined
        run()
      },
      isRare() ? rarely : dense
    )
    // Im Browser ist der Termin eine Zahl; in Node hält er den Prozess nicht am Leben.
    if (typeof timer === 'object') timer.unref()
  }
  function stop(): void {
    clearTimeout(timer)
    timer = undefined
    made = 0
  }

  return {
    later,
    stop,
    reset() {
      const sooner = timer && isRare()
      if (sooner) stop()
      made = 0
      if (sooner) later()
    },
    isSoon: () => timer !== undefined && !isRare()
  }
}

/** Für den, der sagt, er versuche es von selbst erneut: nach einer guten halben Stunde seltener, aber ohne Ende. */
export const createEndlessRetry = (run: () => void): Retry => createRetry(run, HALF_HOUR, RARELY_MS)
