import * as v from 'valibot'
import { FILE_REASONS } from '../file-problem'
import { workflowDefinitionSchema } from '../workflows/model'
import type { BpmnMetadata } from '../workflows/bpmn'
import { none, request, schemaOf } from './define'
import { name } from './values'

const key = v.pipe(name, v.regex(/^\S+$/))
const file = v.pipe(name, v.nonEmpty())
const base = { file, revision: key }
const source = { ...base, next: file, id: key }
const metadata = schemaOf<BpmnMetadata>()(
  v.object({ targetNamespace: v.string(), id: v.optional(v.string()), isExecutable: v.optional(v.string()) })
)
const problem = v.object({
  entry: v.string(),
  reason: v.picklist([
    ...FILE_REASONS,
    'invalid',
    'xml',
    'unsupported',
    'immutable',
    'integrity',
    'archived',
    'binding',
    'referenced',
    'conflict'
  ]),
  created: v.optional(v.string())
})
const document = v.object({ file: v.string(), revision: v.string(), definition: workflowDefinitionSchema, metadata })
const preview = v.object({
  nodes: v.array(v.object({ x: v.number(), y: v.number(), width: v.number(), height: v.number(), kind: v.string() })),
  flows: v.array(v.object({ from: v.number(), to: v.number() }))
})
const summary = v.object({
  preview,
  file: v.string(),
  revision: v.string(),
  id: v.string(),
  name: v.string(),
  version: v.optional(v.string()),
  archived: v.boolean()
})
const listing = v.object({ items: v.array(summary), problems: v.array(problem) })
const outcome = v.union([document, problem])

// Dieselbe Obergrenze wie beim XML-Import. Zyklische oder nicht serialisierbare Einstellungen ablehnen.
const definition = v.pipe(
  workflowDefinitionSchema,
  v.check((value) => {
    try {
      return JSON.stringify(value).length <= 1_000_000
    } catch {
      return false
    }
  })
)

export type WorkflowDocument = v.InferOutput<typeof document>
export type LibraryProblem = v.InferOutput<typeof problem>
export type WorkflowListing = v.InferOutput<typeof listing>

export const workflows = {
  list: request('workflows.list', { in: none, out: v.union([listing, problem]), reads: true }),
  open: request('workflows.open', { in: v.object({ file }), out: outcome, reads: true }),
  version: request('workflows.version', { in: v.object({ id: key, version: key }), out: outcome, reads: true }),
  create: request('workflows.create', { in: v.object({ file, definition }), out: outcome }),
  save: request('workflows.save', { in: v.object({ ...base, definition }), out: outcome }),
  copy: request('workflows.copy', { in: v.object(source), out: outcome }),
  rename: request('workflows.rename', { in: v.object({ ...base, next: file }), out: outcome }),
  archive: request('workflows.archive', { in: v.object({ ...base, archived: v.boolean() }), out: outcome }),
  remove: request('workflows.remove', {
    in: v.object(base),
    out: v.union([v.object({ removed: v.literal(true) }), problem])
  }),
  publish: request('workflows.publish', { in: v.object({ ...base, version: key }), out: outcome }),
  restore: request('workflows.restore', { in: v.object(source), out: outcome })
}
