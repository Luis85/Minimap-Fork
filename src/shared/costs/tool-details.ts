/** Flüchtige Quelldaten. Nur die maskierte Vorschau darf ins lokale Profil. */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { toolSessionStatSchema } from './tool-stats'

export const TOOL_DETAIL_RETENTION_MS = 7 * 86400000
const stamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8640000000000000))
const digest = v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
const preview = v.pipe(v.string(), v.maxLength(2048))
export const toolDetailSchema = v.strictObject({
  sessionId: sessionIdSchema,
  provider: toolSessionStatSchema.entries.provider,
  name: toolSessionStatSchema.entries.name,
  id: v.pipe(v.string(), v.maxLength(128)),
  at: stamp,
  endedAt: v.exactOptional(stamp),
  durationMs: v.exactOptional(v.pipe(v.number(), v.safeInteger(), v.minValue(0))),
  durationSource: v.exactOptional(v.picklist(['reported', 'observed'])),
  source: v.exactOptional(v.picklist(['transcript', 'journal', 'live'])),
  turn: v.exactOptional(digest),
  model: v.exactOptional(v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/))),
  wireName: v.exactOptional(toolSessionStatSchema.entries.name),
  input: v.exactOptional(preview),
  result: v.exactOptional(preview),
  actor: v.exactOptional(digest),
  catalog: v.exactOptional(
    v.strictObject({
      hits: v.pipe(v.array(v.pipe(v.string(), v.maxLength(128))), v.maxLength(50)),
      total: v.pipe(v.number(), v.safeInteger(), v.minValue(0))
    })
  ),
  status: v.picklist(['open', 'failed', 'succeeded'])
})
export const toolDetailsSchema = v.strictObject({
  enabled: v.boolean(),
  since: v.exactOptional(stamp),
  shared: v.exactOptional(v.boolean()),
  calls: v.pipe(v.array(toolDetailSchema), v.maxLength(500))
})
export type ToolDetail = v.InferOutput<typeof toolDetailSchema>
export type ToolDetails = v.InferOutput<typeof toolDetailsSchema>
export type RawToolDetail = Omit<ToolDetail, 'input' | 'result' | 'catalog'> & { input?: unknown; result?: unknown }
