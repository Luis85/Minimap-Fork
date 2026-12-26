/**
 * Was ein Review entscheidet, als Schema für den Vertrag, und wie eine Notiz heißt. Der Text am Ticket entsteht in
 * `review-write.ts`; diese Datei erreicht auch der Preload und kommt darum ohne die Schreiber aus.
 */
import * as v from 'valibot'
import { messagesFor, type Language } from '../i18n'
import { handoff } from './review-handoff'
import type { ReviewNote } from './review-notes'

const id = v.pipe(v.string(), v.uuid())
export const decisionAction = v.variant('kind', [
  v.strictObject({ kind: v.literal('accept') }),
  v.strictObject({
    kind: v.literal('return'),
    task: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(50000)),
    handoff: v.optional(handoff),
    selected: v.pipe(v.array(id), v.maxLength(1000))
  })
])
export const noteVersions = v.array(v.object({ id, version: v.pipe(v.number(), v.safeInteger(), v.minValue(1)) }))
export type DecisionAction = v.InferOutput<typeof decisionAction>
export function noteLabel({ anchor, revision }: ReviewNote, language: Language) {
  const words = messagesFor(language).workflow.ticketNotes
  if (anchor.kind === 'ticket') return words.ticket
  if (anchor.kind !== 'lines') return words[anchor.kind] + ' · ' + anchor.key + ' · ' + revision
  const range = anchor.start === anchor.end ? String(anchor.start) : anchor.start + '–' + anchor.end
  return anchor.path + ':' + range + ' (' + words[anchor.side] + ')'
}
