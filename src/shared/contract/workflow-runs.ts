import * as v from 'valibot'
import { event, none, request } from './define'
import { name } from './values'
import { effectPlanSchema, secretName, usageSchema } from '../workflows/effects'
import { workflowRunSchema, holdReasonSchema } from '../workflows/journal'

const key = v.pipe(name, v.nonEmpty())
const index = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const reference = { runId: key, sequence: index }
const text = v.pipe(v.string(), v.maxLength(100000))
const control = v.variant('kind', [
  v.object({ ...reference, kind: v.picklist(['pause', 'resume', 'stop', 'cancel', 'restart', 'fork']) }),
  v.object({ ...reference, kind: v.literal('answer'), invocationId: index, questionId: text, answer: text }),
  v.object({ ...reference, kind: v.literal('retry'), invocationId: index }),
  v.object({
    ...reference,
    kind: v.literal('reconcile'),
    invocationId: index,
    outcome: v.picklist(['completed', 'failed'])
  })
])
const reason = v.picklist([
  ...holdReasonSchema.options,
  'invalidDefinition',
  'invalidState',
  'unsafeRestart',
  'invalidTransition',
  'conflict',
  'missing',
  'exists',
  'corrupt',
  'inputs'
])
const issue = v.object({ reason })
const status = v.union([v.object({ runId: key }), issue])
const ok = v.union([v.object({ ok: v.literal(true) }), issue])
const usage = v.object({
  nodeId: key,
  invocationId: index,
  estimate: v.optional(usageSchema),
  measured: v.optional(usageSchema)
})
const item = v.object({ run: workflowRunSchema, usage: v.array(usage) })
const start = v.pipe(
  v.object({
    plan: effectPlanSchema,
    keys: v.pipe(v.array(text), v.maxLength(1000)),
    values: v.record(v.string(), v.union([text, v.boolean(), v.number()]))
  }),
  v.check((value) => JSON.stringify(value).length <= 1000000)
)
export type RunReason = v.InferOutput<typeof reason>
export type RunControl = v.InferOutput<typeof control>
export type RunStart = v.InferOutput<typeof start>
export type MonitoredRun = v.InferOutput<typeof item>
export const workflowRuns = {
  list: request('workflow-runs.list', {
    in: none,
    out: v.union([v.object({ items: v.array(item) }), issue]),
    reads: true
  }),
  preview: request('workflow-runs.preview', {
    in: v.object({ id: key, version: key }),
    out: v.union([v.object({ plan: effectPlanSchema }), issue]),
    reads: true
  }),
  start: request('workflow-runs.start', { in: start, out: status }),
  control: request('workflow-runs.control', { in: control, out: status }),
  revoke: request('workflow-runs.revoke', { in: v.object({ file: key }), out: ok }),
  saveSecret: request('workflow-runs.save-secret', {
    in: v.object({ name: secretName, value: v.pipe(text, v.nonEmpty()) }),
    out: ok
  }),
  changed: event('workflow-runs.changed', v.string())
}
