/** Sessions der eigenen Umgebung lesen. Der öffentliche Stand enthält keine internen Schreiber oder Verbindungskennungen. */
import * as v from 'valibot'
import { evaluation } from '../../harness/evaluation'
import { conversation } from '../../contract/native'
import { sessionList } from '../../contract/sessions'
import { sessionHistorySchema } from '../../contract/session-history'
import { nativeSnapshot } from '../../sessions/native-session'
import { nativeReason } from '../../sessions/native-values'
import { sessionStatuses } from '../../session'
import { sessionIdSchema } from '../../brands'
import { sessionKind, sessionLifecycle, sessionActivity } from '../../sessions/session-record'
import { COMMON_REASONS, defineOperation } from '../define-operation'

const read = {
  useCase: 'read-sessions',
  access: 'see',
  effect: 'read',
  needsApp: true,
  reasons: { unavailable: 'other' }
} as const
const source = v.picklist(['app', 'cli', 'vscode'])
const summary = v.strictObject({
  id: sessionIdSchema,
  kind: sessionKind,
  provider: v.string(),
  title: v.string(),
  holder: v.picklist(['core', 'external']),
  lifecycle: sessionLifecycle,
  activity: sessionActivity,
  origin: v.optional(source),
  automatic: v.boolean()
})
const count = (max: number) => v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(max))
const one = { session: sessionIdSchema }
const reasons = { ...read.reasons, 'not-found': COMMON_REASONS['not-found'] }
export const sessionOverviewList = v.object({ ...sessionList.entries, reason: v.optional(nativeReason) })
export const sessionsList = defineOperation({
  ...read,
  id: 'sessions.list',
  input: v.strictObject({
    details: v.optional(v.boolean()),
    overviews: v.optional(v.boolean()),
    provider: v.optional(v.string()),
    kind: v.optional(sessionKind),
    origin: v.optional(source),
    cursor: v.optional(sessionIdSchema),
    limit: v.optional(count(200), 50)
  }),
  output: v.strictObject({
    list: v.optional(sessionList),
    overview: v.optional(sessionOverviewList),
    snapshots: v.optional(v.array(nativeSnapshot)),
    overviews: v.optional(
      v.array(
        v.strictObject({ folder: v.string(), count: v.number(), status: v.optional(v.picklist(sessionStatuses)) })
      )
    ),
    sessions: v.array(summary),
    cursor: v.optional(sessionIdSchema)
  }),
  description:
    'List sessions in your environment. The details flag is reserved for the app window. Set overviews for counts in accessible recent folders. Pass the returned cursor with the same filters for the next page. unavailable: register missing or unreadable.'
})
export const sessionsGet = defineOperation({
  ...read,
  id: 'sessions.get',
  input: v.strictObject(one),
  output: summary,
  reasons,
  description: 'Get a session in your environment. not-found: unknown session. unavailable: register missing or unreadable.'
})
export const sessionsWatch = defineOperation({
  ...read,
  id: 'sessions.watch',
  kind: 'stream',
  input: v.strictObject({ details: v.optional(v.boolean()), native: v.optional(v.boolean()) }),
  snapshot: v.union([v.array(summary), sessionOverviewList]),
  change: v.union([summary, sessionOverviewList]),
  description:
    'Follow sessions in your environment, starting with a snapshot. The details and native flags are reserved for the app window. unavailable: register missing or unreadable.'
})
export const sessionsRead = defineOperation({
  ...read,
  id: 'sessions.read',
  input: v.strictObject({
    ...one,
    snapshot: v.optional(v.boolean()),
    details: v.optional(v.boolean()),
    limit: v.optional(count(200), 50),
    length: v.optional(count(16000), 4000)
  }),
  output: v.strictObject({
    conversation: v.optional(conversation),
    history: v.optional(sessionHistorySchema),
    entries: v.array(
      v.strictObject({ role: v.picklist(['assistant', 'user', 'tool']), text: v.string(), truncated: v.boolean() })
    ),
    more: v.boolean()
  }),
  reasons: { ...reasons, 'no-history': 'absent' },
  description:
    'Read the last limit entries of a session in your environment, up to length characters per entry. Never reads the screen. The details and snapshot flags are reserved for the app window. not-found: unknown session. no-history: no readable history. unavailable: register missing or unreadable.'
})

export const sessionsEvaluations = defineOperation({
  ...read,
  id: 'sessions.evaluations',
  input: v.strictObject({ ...one, limit: v.optional(count(100), 50) }),
  output: v.strictObject({ runs: v.array(evaluation), more: v.boolean() }),
  reasons,
  description:
    'Read the most recent run evaluations of a session in your environment, oldest first. Unknown measurements are null. No prompt or output. not-found: unknown session. unavailable: register missing or unreadable.'
})
