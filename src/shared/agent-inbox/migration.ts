import type { Refused } from '../file-problem'
import * as v from 'valibot'
import { inboxIdSchema } from './model'

export const migrationHash = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
export const migrationCommand = v.variant('action', [
  v.strictObject({ action: v.literal('preview') }),
  v.strictObject({ action: v.picklist(['confirm', 'abort']), token: migrationHash })
])
const migrationReason = v.picklist(['unavailable', 'unsupported-version', 'invalid', 'stale', 'busy', 'backup-failed'])
export const migrationResult = v.union([
  v.object({
    state: v.literal('preview'),
    token: migrationHash,
    threads: count,
    messages: count,
    profiles: count,
    legacyDocuments: count,
    openQuestions: v.array(inboxIdSchema),
    running: v.array(inboxIdSchema),
    missingJournal: v.boolean(),
    orphaned: v.array(inboxIdSchema)
  }),
  v.object({ state: v.literal('aborted') }),
  v.object({ state: v.literal('migrated'), token: migrationHash }),
  v.object({ reason: migrationReason })
])
export type MigrationCommand = v.InferOutput<typeof migrationCommand>
export type MigrationResult =
  | Extract<v.InferOutput<typeof migrationResult>, { state: string }>
  | Refused<v.InferOutput<typeof migrationReason>>
