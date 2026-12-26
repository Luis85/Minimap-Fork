/** Vertrag für den Assistenten der Workflows: seine Frage, seine Vorschläge und warum es keine gibt. */
import { CALL_REFUSALS } from '../cli-calls/types'
import * as v from 'valibot'
import { request, schemaOf } from './define'
import type { Refused } from '../file-problem'
import { suggestionSchema } from '../workflows/assistant'
import { workflowDefinitionSchema } from '../workflows/model'

const text = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(8000))
/** Auch die Eingabe von `workflows.ask-assistant` (workflow-board/83). */
export const assistantRequest = v.strictObject({
  mode: v.picklist(['draft', 'edit', 'analysis']),
  definition: workflowDefinitionSchema,
  instructions: text,
  selection: v.optional(v.pipe(text, v.maxLength(200)))
})
export const assistantAnswer = v.union([
  v.object({ changes: v.array(suggestionSchema) }),
  v.object({ notes: v.array(text) })
])
/** Warum es keinen Vorschlag gibt. */
export const ASSISTANT_REASONS = [
  'denied',
  'auth',
  'unavailable',
  'invalid',
  ...CALL_REFUSALS,
  'sensitive',
  'cancelled',
  'failed'
] as const
export type AssistantRequest = v.InferOutput<typeof assistantRequest>
export type AssistantResult = v.InferOutput<typeof assistantAnswer> | Refused<(typeof ASSISTANT_REASONS)[number]>
const output = schemaOf<AssistantResult>()(
  v.union([...assistantAnswer.options, v.object({ reason: v.picklist(ASSISTANT_REASONS) })])
)
export const workflowAssistant = { ask: request('workflow-assistant.ask', { in: assistantRequest, out: output }) }
