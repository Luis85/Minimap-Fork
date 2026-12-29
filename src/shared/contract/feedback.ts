/** Dialog und lokale Entwürfe im Fenster (release/08). Für GitHub gelten die drei Operationen am Tor. */
import * as v from 'valibot'
import { feedbackPreview, feedbackPublish, feedbackReconcile } from '../agent-api/operations/give-feedback'
import {
  FEEDBACK_DRAFT_FAILURES,
  feedbackDraft,
  feedbackFields,
  feedbackId,
  feedbackRef,
  feedbackSummary,
  type FeedbackFields
} from '../feedback'
import { message, none, request, schemaOf } from './define'
import { operationRequest } from './operation-request'

const registration = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const dialog = v.object({ registration })
const drafts = v.array(feedbackSummary)
const failed = v.object({ reason: v.picklist([...FEEDBACK_DRAFT_FAILURES, 'feedback-closed'] as const) })
const result = <Value extends v.GenericSchema>(value: Value) => v.union([v.object({ value }), failed])

/** Wie andere GitHub-Texte mit Platz für lange Beispiele. Im Profil darf auch ein älterer Text lesbar bleiben. */
export const FEEDBACK_LIMITS = { title: 256, description: 65_536, steps: 65_536 } as const
const fields = schemaOf<FeedbackFields>()(
  v.object({
    ...feedbackFields.entries,
    title: v.pipe(v.string(), v.maxLength(FEEDBACK_LIMITS.title)),
    description: v.pipe(v.string(), v.maxLength(FEEDBACK_LIMITS.description)),
    steps: v.pipe(v.string(), v.maxLength(FEEDBACK_LIMITS.steps))
  })
)
const ref = v.object(feedbackRef.entries)
const sequence = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
/** Noch keine Antwort auf die letzte Eingabe: Die Nummer bindet die Fortsetzung an genau diese Eingabe. */
const edit = v.object({ ref: v.optional(v.union([ref, v.object({ after: sequence })])), fields })
const save = v.object({ registration, sequence, edit })
export type FeedbackSave = v.InferOutput<typeof save>

export const feedback = {
  /** Vor der ersten Eingabe schützt das Fenster auch ohne Ordner die laufende Bearbeitung. */
  open: request('feedback.open', {
    in: none,
    out: result(v.object({ registration, drafts, version: v.string() })),
    reads: true
  }),
  close: request('feedback.close', { in: dialog, out: v.boolean(), reads: true }),
  /** Entwertet die stille Prüfung auch dann, wenn der Inhalt das Fenster nicht verlassen darf. */
  changed: message('feedback.changed', { in: dialog }),
  list: request('feedback.list', { in: dialog, out: result(drafts), reads: true }),
  read: request('feedback.read', {
    in: v.object({ registration, id: feedbackId }),
    out: result(feedbackDraft),
    reads: true
  }),
  save: request('feedback.save', {
    in: save,
    out: result(feedbackDraft)
  }),
  remove: request('feedback.remove', {
    in: v.object({ registration, ref }),
    out: result(v.literal(true))
  }),
  preview: operationRequest(feedbackPreview),
  publish: operationRequest(feedbackPublish),
  reconcile: operationRequest(feedbackReconcile)
}
