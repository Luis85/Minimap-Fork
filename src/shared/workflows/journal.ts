import * as v from 'valibot'
import { engineStateSchema, readEngineState } from './engine'
import { readWorkflow, workflowDefinitionSchema } from './model'

const id = v.pipe(v.string(), v.nonEmpty())
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const sequence = v.pipe(count, v.minValue(1))
const checkpoint = v.object({
  sequence,
  at: count,
  kind: v.picklist([
    'start',
    'pause',
    'resume',
    'stop',
    'cancel',
    'complete',
    'fail',
    'reject',
    'ask',
    'answer',
    'timeout',
    'unknown',
    'retry',
    'revise',
    'reconcile',
    'recover',
    'restart',
    'fork'
  ]),
  invocationId: v.optional(sequence),
  questionId: v.optional(id),
  outcome: v.optional(v.picklist(['completed', 'failed'])),
  targetId: v.optional(id),
  issued: v.array(sequence),
  state: engineStateSchema
})
export type WorkflowCheckpoint = v.InferOutput<typeof checkpoint>

const snapshot = v.object({
  runId: id,
  definition: workflowDefinitionSchema,
  source: v.optional(v.object({ runId: id, sequence })),
  checkpoints: v.pipe(v.array(checkpoint), v.nonEmpty())
})
export type WorkflowRun = v.InferOutput<typeof snapshot>

function validCheckpoint(run: WorkflowRun, entry: WorkflowCheckpoint, index: number, nodes: Set<string>) {
  const { state } = entry
  if (entry.sequence !== index + 1 || state.runId !== run.runId) return false
  if (state.workflowId !== run.definition.id || state.version !== run.definition.version) return false
  if ('reason' in readEngineState(state)) return false
  if (state.tokens.some((t) => !nodes.has(t.nodeId)) || state.completed.some((key) => !nodes.has(key))) return false
  return entry.issued.every((key) => state.pending.some((p) => p.invocationId === key && p.status === 'running'))
}

/** Ein beschädigter Prüfpunkt macht den gesamten Lauf unzuverlässig. Nie als leeren Lauf lesen. */
export const workflowRunSchema = v.pipe(
  snapshot,
  v.check((run) => {
    if (!run.definition.version || 'reason' in readWorkflow(run.definition)) return false
    const nodes = new Set(run.definition.nodes.map((n) => n.id))
    return run.checkpoints.every((entry, index) => validCheckpoint(run, entry, index, nodes))
  })
)
