/** Flüchtige Quelldaten. Nur die maskierte Vorschau darf ins lokale Profil. */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { toolSessionStatSchema } from './tool-stats'

export const TOOL_DETAIL_RETENTION_MS = 7 * 86400000
const preview = v.pipe(v.string(), v.maxLength(2048))
export const toolDetailSchema = v.strictObject({
  sessionId: sessionIdSchema,
  provider: toolSessionStatSchema.entries.provider,
  name: toolSessionStatSchema.entries.name,
  id: v.pipe(v.string(), v.maxLength(128)),
  at: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8640000000000000)),
  input: v.exactOptional(preview),
  result: v.exactOptional(preview),
  status: v.picklist(['open', 'failed', 'succeeded'])
})
export const toolDetailsSchema = v.strictObject({
  enabled: v.boolean(),
  calls: v.pipe(v.array(toolDetailSchema), v.maxLength(500))
})
export type ToolDetail = v.InferOutput<typeof toolDetailSchema>
export type ToolDetails = v.InferOutput<typeof toolDetailsSchema>
export type RawToolDetail = Omit<ToolDetail, 'input' | 'result'> & { input?: unknown; result?: unknown }
