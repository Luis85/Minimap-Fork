import * as v from 'valibot'
import { journalEntry, pendingReviewEntries, type ReviewNotes } from '../workflow/review-notes'
import { inboxIdSchema } from './model'

const ticket = v.pipe(v.string(), v.nonEmpty(), v.maxLength(4096))
/** V08 verknüpft erst beim ausdrücklichen Senden eine adressierte Unterhaltung:
 * createChat mit threadId als idempotencyKey. Den Auftrag vor dem Senden
 * lokal je Verweis sichern, bei Antwortverlust unverändert wiederholen.
 * Die zurückgegebene ID beim Verweis speichern und für sendMessage nutzen. */
const reference = v.strictObject({ environment: inboxIdSchema, ticket, threadId: inboxIdSchema })
/** Ein Prüfereignis hat weder Adressaten noch einen Zustellauftrag. */
export const reviewEvent = v.pipe(
  v.strictObject({ kind: v.literal('review'), ...journalEntry.entries }),
  v.check((entry) => v.is(journalEntry, entry))
)
const thread = v.object({ reference, events: v.pipe(v.array(reviewEvent), v.nonEmpty()) })
const unavailable = v.object({ reason: v.literal('unavailable') })
export const reviewThreadsReply = v.union([v.object({ threads: v.array(thread) }), unavailable])
export const reviewThreadReply = v.union([
  v.object({ thread }),
  unavailable,
  v.object({ reason: v.literal('missing') })
])
export const reviewThreadQuery = v.strictObject({ path: ticket, reference: v.optional(reference) })
export type ReviewThreadQuery = v.InferOutput<typeof reviewThreadQuery>

/** Die erste gespeicherte Fassung bleibt auch nach dem Entfernen im Journal.
 * Ihre UUID identifiziert den Chat ohne eine zweite, konkurrierende Anlage. */
export function projectReviewThread(environment: string, path: string, journal: ReviewNotes['journal']) {
  const first = journal[0]
  if (!first) return
  const events = pendingReviewEntries(journal, new Set()).map((entry) => ({ ...entry, kind: 'review' as const }))
  return { reference: { environment, ticket: path, threadId: first.note.id }, events }
}
