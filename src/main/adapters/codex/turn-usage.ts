import * as v from 'valibot'

const tokens = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const usage = v.object({ last: v.object({ inputTokens: tokens, outputTokens: tokens }) })

export type Measured = v.InferOutput<typeof usage>['last']

/** Vor der ersten Messung ist die Summe undefined, bei einer Lücke bleibt sie bis zum Ende null. */
export function addUsage(sum: Measured | undefined | null, update: unknown): Measured | null {
  const read = v.safeParse(usage, update)
  if (sum === null || !read.success) return null
  const { last } = read.output
  if (!sum) return last
  const inputTokens = sum.inputTokens + last.inputTokens
  const outputTokens = sum.outputTokens + last.outputTokens
  return Number.isSafeInteger(inputTokens) && Number.isSafeInteger(outputTokens) ? { inputTokens, outputTokens } : null
}
