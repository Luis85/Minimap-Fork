import * as v from 'valibot'
import { providerAuthStatusSchema } from '../agent-provider'

const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
export const diagnosisAction = v.picklist(['check', 'rebuild', 'reconcile', 'export'])
export const diagnosisSummary = v.strictObject({
  operation: v.picklist([...diagnosisAction.options, 'blocked']),
  journal: v.picklist(['healthy', 'damaged', 'unavailable']),
  provider: providerAuthStatusSchema,
  threads: count,
  agents: count,
  messages: count,
  invalid: count,
  orphaned: count,
  failed: count,
  uncertain: count,
  connections: count,
  pending: count,
  records: v.strictObject({ delivery: count, publication: count, checkpoint: count, claims: count })
})
export const diagnosisResult = v.union([
  v.strictObject({ value: diagnosisSummary }),
  v.strictObject({ reason: v.picklist(['unavailable', 'conflict', 'busy']) })
])
export type DiagnosisAction = v.InferOutput<typeof diagnosisAction>
export type DiagnosisResult = v.InferOutput<typeof diagnosisResult>
export type DiagnosisSummary = v.InferOutput<typeof diagnosisSummary>
