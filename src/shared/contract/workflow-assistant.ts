import * as v from 'valibot'
import { request } from './define'
import { suggestionSchema } from '../workflows/assistant'
import { workflowDefinitionSchema } from '../workflows/model'

const text = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(8000))
const input = v.strictObject({
  mode: v.picklist(['draft', 'edit', 'analysis']),
  definition: workflowDefinitionSchema,
  instructions: text,
  selection: v.optional(v.pipe(text, v.maxLength(200)))
})
const output = v.union([
  v.object({ changes: v.array(suggestionSchema) }),
  v.object({ notes: v.array(text) }),
  v.object({ reason: v.picklist(['denied', 'auth', 'unavailable', 'invalid', 'sensitive', 'cancelled', 'failed']) })
])
export type AssistantRequest = v.InferOutput<typeof input>
export type AssistantResult = v.InferOutput<typeof output>
export const workflowAssistant = { ask: request('workflow-assistant.ask', { in: input, out: output }) }
