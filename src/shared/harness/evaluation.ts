/** Der geschlossene Inhalt einer Laufauswertung. Fehlende Messwerte sind von gemeldeten Nullen verschieden. */
import * as v from 'valibot'
import { sequence } from '../sessions/native-values'

export const evaluation = v.strictObject({
  runId: v.pipe(v.string(), v.uuid()),
  result: v.picklist(['completed', 'interrupted', 'failed', 'unknown']),
  durationMs: v.nullable(sequence),
  inputTokens: v.nullable(sequence),
  outputTokens: v.nullable(sequence),
  costUSD: v.nullable(v.pipe(v.number(), v.finite(), v.minValue(0))),
  interventions: v.array(
    v.picklist(['steered', 'resolved', 'redacted', 'tightened', 'answered', 'queued', 'stop-suggested'])
  ),
  limits: v.array(v.picklist(['steps', 'time', 'cost']))
})
export type Evaluation = v.InferOutput<typeof evaluation>
