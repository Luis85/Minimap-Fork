/**
 * Dauerhafter Eintrag einer Session. Die Kennung bleibt auch bei einem Wechsel der Anbieterkennung erhalten.
 * Ein unbekannter Stand ist weder eine Freigabe noch ein Ende.
 */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'
import { cwd, identifier, sequence } from './native-values'

export const sessionKind = v.picklist(['native', 'terminal', 'shell'])
export const sessionActivity = v.picklist(['running', 'needs-you', 'free', 'unknown'])
export const sessionLifecycle = v.picklist(['starting', 'live', 'detached', 'ended', 'lost', 'unreconciled', 'unclear'])
const sessionEndReason = v.picklist(['exited', 'closed', 'stopped', 'failed', 'connection-lost', 'core-ended'])
const sessionRecord = v.strictObject({
  id: sessionIdSchema,
  kind: sessionKind,
  backend: v.strictObject({
    provider: identifier,
    account: v.optional(identifier),
    catalogueId: v.optional(sessionIdSchema),
    handles: v.pipe(v.array(sessionIdSchema), v.nonEmpty()),
    terminalId: v.optional(identifier)
  }),
  place: v.strictObject({ environment: cwd, cwd, worktree: v.optional(cwd) }),
  origin: v.strictObject({
    singleTurn: v.optional(v.picklist(['inbox', 'autopilot', 'assistant', 'thought', 'review', 'commit'])),
    catalogStart: v.optional(v.boolean()),
    request: v.optional(identifier),
    startedFrom: v.optional(sessionIdSchema),
    automatic: v.optional(v.boolean()),
    parent: v.optional(sessionIdSchema),
    agent: v.optional(identifier),
    epics: v.optional(v.array(identifier)),
    source: v.optional(v.picklist(['app', 'cli', 'vscode']))
  }),
  title: v.string(),
  createdAt: sequence,
  updatedAt: sequence,
  seq: sequence,
  holder: v.picklist(['core', 'external']),
  lifecycle: sessionLifecycle,
  reason: v.optional(sessionEndReason),
  activity: sessionActivity,
  source: v.picklist(['harness', 'provider-poll']),
  fence: sequence,
  writer: v.nullable(v.strictObject({ fence: sequence, by: identifier })),
  observers: v.array(identifier)
})
export type SessionRecord = v.InferOutput<typeof sessionRecord>
export type SessionEndReason = v.InferOutput<typeof sessionEndReason>

/** Jeder Eintrag wird unabhängig geprüft, damit eine kaputte Zeile keine andere verdrängt. */
export function readSessionRecords(rows: unknown): SessionRecord[] {
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row) => {
    const parsed = v.safeParse(sessionRecord, row)
    if (!parsed.success) return []
    const record = parsed.output
    if (record.writer && record.writer.fence !== record.fence) return []
    if (record.lifecycle === 'ended' && !record.reason) return []
    return [record]
  })
}
