import * as v from 'valibot'
import { FULL_HASH } from './git/history'
const id = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const at = {
  repository: v.pipe(v.string(), v.regex(/^[\w.-]+\/[\w.-]+$/)),
  number: id,
  head: v.pipe(v.string(), v.regex(FULL_HASH))
}
const login = v.pipe(v.string(), v.nonEmpty())
/** Beim Lesen zählt das Konto nur, wenn der Aufrufer eins nennt. */
const read = { ...at, login: v.exactOptional(login) }
const run = { run: id, attempt: id }
/** Das eine Schema je Vorgang; `more` trägt, was nur ein Eintrag dazu nimmt. */
const requestWith = <More extends v.ObjectEntries>(more: More) =>
  v.variant('op', [
    v.object({ ...read, ...more, op: v.literal('list') }),
    v.object({ ...read, ...run, ...more, op: v.literal('logs') }),
    v.object({ ...at, ...run, ...more, login, op: v.picklist(['rerun', 'failed']) })
  ])
export const workflowRequest = requestWith({})
/** Dasselbe aus dem Fenster: `pr` ist der Pull Request aus der Liste, für den `list` und `logs` fragen (git/14). */
export const windowWorkflowRequest = requestWith({ pr: v.pipe(v.string(), v.nonEmpty()) })
export const workflowRun = v.object({
  id,
  name: v.nullable(v.string()),
  head_sha: v.string(),
  run_attempt: id,
  run_number: id,
  status: v.string(),
  conclusion: v.nullable(v.string()),
  event: v.string(),
  created_at: v.string()
})
export const workflowReport = v.variant('kind', [
  v.object({ kind: v.literal('runs'), runs: v.array(workflowRun), more: v.boolean() }),
  v.object({ kind: v.literal('logs'), text: v.string(), truncated: v.boolean() }),
  v.object({ kind: v.literal('queued') })
])
export type WorkflowRun = v.InferOutput<typeof workflowRun>
export type WorkflowRequest = v.InferOutput<typeof workflowRequest>
export type WindowWorkflowRequest = v.InferOutput<typeof windowWorkflowRequest>
/** Die lesenden Vorgänge. */
export type WorkflowRead = Extract<WorkflowRequest, { op: 'list' | 'logs' }>
export type WorkflowReport = v.InferOutput<typeof workflowReport>
