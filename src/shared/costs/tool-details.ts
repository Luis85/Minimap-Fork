/** Flüchtige Quelldaten. Nur die maskierte Vorschau darf ins lokale Profil. */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { toolSessionStatSchema } from './tool-stats'

export const TOOL_DETAIL_RETENTION_MS = 7 * 86400000
const stamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(8640000000000000))
const digest = v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
const preview = v.pipe(v.string(), v.maxLength(2048))
export const callRetentionSchema = v.union([
  v.literal('all'),
  v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(3650))
])
export type CallRetention = v.InferOutput<typeof callRetentionSchema>
export const DEFAULT_CALL_RETENTION = 30

/** Verbrauch gilt für die gesamte Nachricht oder den gesamten Lauf, auch bei parallelen Werkzeugen. */
const tokens = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const stepUsage = v.object({
  scope: v.picklist(['message', 'turn']),
  input: tokens,
  output: tokens,
  cacheRead: v.exactOptional(tokens),
  cacheWrite: v.exactOptional(tokens)
})
const operation = v.pipe(v.string(), v.nonEmpty(), v.maxLength(128))
export const searchFactsSchema = v.object({
  total: v.pipe(tokens, v.maxValue(8192)),
  hits: v.pipe(
    v.array(
      v.object({
        id: operation,
        rank: v.pipe(tokens, v.minValue(1)),
        withSchema: v.boolean(),
        score: v.exactOptional(tokens)
      })
    ),
    v.maxLength(8192)
  ),
  version: v.exactOptional(v.pipe(v.string(), v.regex(/^v1-[a-f0-9]{16}$/))),
  available: v.exactOptional(v.pipe(v.array(operation), v.maxLength(8192)))
})
export type SearchFacts = v.InferOutput<typeof searchFactsSchema>
export const technicalCallSchema = v.object({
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
  actor: v.exactOptional(digest),
  parent: v.exactOptional(digest),
  task: v.exactOptional(digest),
  usage: v.exactOptional(stepUsage),
  search: v.exactOptional(searchFactsSchema),
  status: v.picklist(['open', 'failed', 'succeeded'])
})
export type TechnicalCall = v.InferOutput<typeof technicalCallSchema>
export const toolDetailSchema = v.strictObject({
  ...technicalCallSchema.entries,
  input: v.exactOptional(preview),
  result: v.exactOptional(preview),
  catalog: v.exactOptional(
    v.strictObject({
      hits: v.pipe(v.array(v.pipe(v.string(), v.maxLength(128))), v.maxLength(50)),
      total: v.pipe(v.number(), v.safeInteger(), v.minValue(0))
    })
  )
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
