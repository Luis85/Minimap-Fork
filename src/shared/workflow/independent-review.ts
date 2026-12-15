import * as v from 'valibot'
import { identifier, nativeSessionId } from '../sessions/native-values'
const line = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4000))
export const independentReport = v.object({
  sessionId: nativeSessionId,
  revision: identifier,
  verdict: v.object({ date: v.pipe(v.string(), v.isoDate()), verdict: v.picklist(['accept', 'return']), reason: line }),
  observations: v.pipe(v.array(line), v.nonEmpty(), v.maxLength(100)),
  unchecked: v.pipe(v.array(line), v.maxLength(100))
})
export const independentState = v.object({
  enabled: v.boolean(),
  state: v.picklist(['idle', 'running', 'complete', 'incomplete', 'unavailable', 'stale']),
  head: v.nullable(v.string()),
  report: v.nullable(independentReport)
})
export type IndependentState = v.InferOutput<typeof independentState>

export function independentAccepted(state: IndependentState | undefined | null, head: string | null | undefined) {
  return (
    !!head &&
    state?.state === 'complete' &&
    state.head === head &&
    state.report?.verdict.verdict === 'accept' &&
    !state.report.unchecked.length
  )
}
