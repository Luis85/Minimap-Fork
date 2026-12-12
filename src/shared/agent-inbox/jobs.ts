import type { Refused } from '../file-problem'
import * as v from 'valibot'
import { inboxIdSchema as id } from './model'
import { inboxAgentAddress as agent } from './access'

const note = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(4000))
const revision = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const action = v.variant('kind', [
  v.strictObject({ kind: v.literal('resolve'), confirmed: v.literal(true), note }),
  v.strictObject({ kind: v.literal('complete'), note }),
  v.strictObject({ kind: v.literal('decline'), note }),
  v.strictObject({ kind: v.literal('block'), note }),
  v.strictObject({ kind: v.literal('ask'), note }),
  v.strictObject({ kind: v.literal('reassign'), target: agent, note, confirmed: v.literal(true) })
])
export const jobCommand = v.strictObject({ deliveryId: id, revision, action })
export const jobDecision = v.strictObject({
  id,
  revision,
  action,
  language: v.picklist(['de', 'en']),
  at: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  notificationId: v.optional(id),
  replacementId: v.optional(id),
  replacementThread: v.optional(id)
})
export const jobState = v.picklist([
  'queued',
  'claimed',
  'running',
  'completed',
  'failed',
  'uncertain',
  'declined',
  'blocked',
  'question',
  'reassigned'
])
export const continuationSummary = v.strictObject({
  orderId: id,
  condition: v.picklist(['all', 'first']),
  recipient: v.string(),
  triggerId: id,
  results: v.pipe(v.array(id), v.minLength(1), v.maxLength(100))
})
export type ContinuationSummary = v.InferOutput<typeof continuationSummary>

export const jobSummary = v.object({
  deliveryId: id,
  revision,
  threadId: id,
  messageId: id,
  recipient: agent,
  state: jobState,
  fingerprint: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/)),
  decision: v.optional(jobDecision),
  summary: v.optional(continuationSummary)
})
const refusal = v.object({
  reason: v.picklist(['busy', 'conflict', 'unavailable', 'unauthorized', 'missing', 'uncertain', 'invalid_input'])
})
export const jobList = v.union([v.object({ value: v.array(jobSummary) }), refusal])
export const jobResult = v.union([v.object({ value: jobSummary }), refusal])

export type JobSummary = v.InferOutput<typeof jobSummary>
export type JobAction = v.InferOutput<typeof action>
export type JobCommand = v.InferOutput<typeof jobCommand>
export type JobDecision = v.InferOutput<typeof jobDecision>
export type JobResult = { value: JobSummary } | Refused<v.InferOutput<typeof refusal>['reason']>
