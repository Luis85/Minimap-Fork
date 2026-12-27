/**
 * Verfolgt einen Start vom Handy (remote-control/296): meldet jeden Schritt und beendet den Start, wenn einer nicht
 * antwortet. Die Grenzen liegen nicht unter denen, die Git und die Einrichtung selbst haben.
 */
import { START_STEPS, type StartProgress, type StartStep } from '../../shared/remote/start-steps'

const MINUTE_MS = 60_000
/** So lange darf ein Schritt höchstens dauern. */
export const STEP_LIMIT_MS: Readonly<Record<StartStep, number>> = {
  checking: 2 * MINUTE_MS,
  fetching: 3 * MINUTE_MS,
  folder: 8 * MINUTE_MS,
  preparing: 21 * MINUTE_MS,
  agent: 3 * MINUTE_MS
}
/** So lange hat die abgebrochene Arbeit, um aufzuräumen und zu sagen, was liegen blieb. */
export const GRACE_MS = 5_000

export type StartWatch = ReturnType<typeof startWatch>

export function startWatch(first: readonly StartStep[], report: (progress: StartProgress) => void = () => {}) {
  const planned = new Set(first)
  const late = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    /** Bricht ab, was der überfällige Schritt noch tut. */
    signal: late.signal,
    enter(step: StartStep): void {
      if (late.signal.aborted) return
      clearTimeout(timer)
      timer = setTimeout(() => late.abort(), STEP_LIMIT_MS[step])
      planned.add(step)
      report({ steps: START_STEPS.filter((one) => planned.has(one)), running: step })
    },
    /** Das Ergebnis; ohne eines antwortete ein Schritt auch nach dem Abbruch nicht. */
    async outcome<T>(work: Promise<T>): Promise<T | undefined> {
      let grace: ReturnType<typeof setTimeout> | undefined
      const silent = new Promise<undefined>((resolve) => {
        late.signal.addEventListener('abort', () => (grace = setTimeout(() => resolve(undefined), GRACE_MS)))
      })
      try {
        return await Promise.race([work, silent])
      } finally {
        clearTimeout(timer)
        clearTimeout(grace)
      }
    }
  }
}
