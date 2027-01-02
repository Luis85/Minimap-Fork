/** Seiten der Werkzeuganalyse der eigenen Umgebung. Nur freigegebene Vorschauen enthalten maskierte Inhalte. */
import * as v from 'valibot'
import type { AbsolutePath } from '../../brands'
import { bucketSchema } from '../../costs/cost-schema'
import type { ToolDataset } from '../../costs/tool-dataset'
import { toolDetailSchema } from '../../costs/tool-details'
import { TOOL_GROUPS } from '../../costs/tool-group'
import { toolSessionStatSchema } from '../../costs/tool-stats'
import { defineOperation } from '../define-operation'

const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const snapshot = v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
const identifier = toolSessionStatSchema.entries.name
const session = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
const filters = {
  range: v.exactOptional(v.picklist([7, 30, 'all'])),
  group: v.exactOptional(v.picklist(TOOL_GROUPS)),
  session: v.exactOptional(session),
  selected: v.exactOptional(identifier)
}
const input = v.strictObject({
  ...filters,
  section: v.picklist(['daily', 'sessions', 'previews']),
  offset: v.exactOptional(count),
  snapshot: v.exactOptional(snapshot)
})
const usage = v.array(
  v.strictObject({
    day: v.pipe(v.string(), v.regex(/^(?:\d{4}-\d{2}-\d{2}|unknown)?$/)),
    model: identifier,
    effort: identifier,
    tokens: v.strictObject(bucketSchema.entries.tokens.entries)
  })
)
const sessionRow = v.strictObject({
  sessionId: session,
  provider: v.literal('claude'),
  periodUsage: v.strictObject({ own: usage, subagents: usage }),
  wholeSession: v.strictObject({
    runtimeMs: v.nullable(count),
    runtimeSource: v.nullable(v.picklist(['reported', 'timestamps'])),
    modelTimeMs: v.nullable(count),
    turns: count,
    turnMs: count,
    compactions: count
  })
})
const page = {
  snapshot,
  offset: count,
  total: count,
  nextOffset: v.exactOptional(count),
  timeZone: v.pipe(v.string(), v.nonEmpty(), v.maxLength(128)),
  today: v.pipe(v.string(), v.isoDate()),
  since: v.exactOptional(count)
}
const output = v.variant('section', [
  v.strictObject({
    ...page,
    section: v.literal('daily'),
    rows: v.pipe(v.array(v.strictObject(toolSessionStatSchema.entries)), v.maxLength(50))
  }),
  v.strictObject({ ...page, section: v.literal('sessions'), rows: v.pipe(v.array(sessionRow), v.maxLength(50)) }),
  v.strictObject({ ...page, section: v.literal('previews'), rows: v.pipe(v.array(toolDetailSchema), v.maxLength(50)) })
])
const reasons = {
  'analytics-unavailable': 'absent',
  'previews-not-shared': 'other',
  'stale-snapshot': 'conflict'
} as const
const read = {
  useCase: 'read-tool-analytics',
  access: 'see',
  effect: 'read',
  needsApp: true,
  reasons
} as const
export const analyticsSnapshot = defineOperation({
  ...read,
  id: 'analytics.snapshot',
  input: v.strictObject(filters),
  output: v.strictObject({ snapshot, today: page.today, timeZone: page.timeZone, dailyRows: count }),
  description:
    'Freeze all sections in this environment for up to five minutes. Pass the snapshot and identical filters to analytics.read for each section. At most eight snapshots per profile.',
  example: { range: 7 }
})
export const analyticsDescribe = defineOperation({
  ...read,
  id: 'analytics.describe',
  input: v.strictObject({}),
  output: v.strictObject({
    schema: v.string(),
    sections: v.array(v.string()),
    sources: v.array(v.string()),
    limits: v.array(v.string())
  }),
  description: 'Describe local analytics sources, coverage and measurement limits. Contains no session content.',
  example: {}
})
export const analyticsRead = defineOperation({
  id: 'analytics.read',
  useCase: 'read-tool-analytics',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input,
  output,
  reasons,
  description:
    'Read up to 50 tool analytics rows for your environment. Choose daily counts and measured milliseconds, sessions with period token usage and whole-session totals, or separately shared masked previews. Previews are partial and may be truncated. Use selected for one tool name. For other sections or pages use the same snapshot. For another page pass nextOffset as offset, the snapshot and the same filters. On stale-snapshot restart at zero. previews-not-shared means the human has not shared previews.',
  example: { section: 'daily', range: 7 }
})

export type AnalyticsInput = v.InferOutput<typeof input>
export type AnalyticsPage = Omit<v.InferInput<typeof output>, 'section' | 'rows'> & {
  section: AnalyticsInput['section']
  rows: ToolDataset['daily'] | ToolDataset['sessions'] | NonNullable<ToolDataset['previews']>
}

/** Der Dienst bildet die Seite und prüft beim Lesen Freigabe und Fingerabdruck. */
export type AnalyticsRead = (
  root: AbsolutePath,
  input: AnalyticsInput
) => Promise<{ ok: true; value: AnalyticsPage } | { reason: keyof typeof reasons }>
