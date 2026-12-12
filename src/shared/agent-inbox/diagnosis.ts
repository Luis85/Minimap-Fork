import type { Refused } from '../file-problem'
import * as v from 'valibot'
import { providerAuthStatusSchema } from '../agent-provider'

const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
export const diagnosisAction = v.picklist(['check', 'rebuild', 'reconcile', 'export'])
const diagnosisSummary = v.strictObject({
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
const diagnosisReason = v.picklist(['unavailable', 'conflict', 'busy'])
export const diagnosisResult = v.union([
  v.strictObject({ value: diagnosisSummary }),
  v.strictObject({ reason: diagnosisReason })
])
export type DiagnosisAction = v.InferOutput<typeof diagnosisAction>
export type DiagnosisResult = { value: DiagnosisSummary } | Refused<v.InferOutput<typeof diagnosisReason>>
export type DiagnosisSummary = v.InferOutput<typeof diagnosisSummary>
