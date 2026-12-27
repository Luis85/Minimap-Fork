import type { AbsolutePath } from '../../shared/brands'
import type { Evaluation } from '../../shared/harness/evaluation'
import type { HarnessRefusal } from '../../shared/harness/refusals'

export interface TurnHarness {
  steps?: number | undefined
  redact?(text: string): string
}

export type Interventions = Evaluation['interventions']
export type Prepared = {
  prompt: string
  timeMs?: number | undefined
  harness?: TurnHarness | undefined
  interventions: Interventions
}
export type PrepareTurn = (
  root: AbsolutePath,
  cwd: AbsolutePath,
  prompt: string,
  provider?: string
) => Prepared | { reason: HarnessRefusal }

/** Der Zeitgeber erfasst auch die Vorbereitung im Adapter. Eine bestehende Frist bleibt die Obergrenze. */
export function turnWindow(signal: AbortSignal, timeMs: number | undefined, deadline = Infinity, now = Date.now()) {
  if (timeMs === undefined || now + timeMs >= deadline)
    return { signal, deadline, expired: () => false, dispose() {} }
  const end = now + timeMs
  const late = new AbortController()
  const timer = setTimeout(() => late.abort(), Math.min(timeMs, 2_147_483_647))
  return {
    signal: AbortSignal.any([signal, late.signal]),
    deadline: end,
    expired: () => late.signal.aborted && !signal.aborted,
    dispose: () => clearTimeout(timer)
  }
}
