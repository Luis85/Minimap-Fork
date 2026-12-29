/** Dialog und lokale Entwürfe im Fenster (release/08). Für GitHub gelten die drei Operationen am Tor. */
import * as v from 'valibot'
import { feedbackPreview, feedbackPublish, feedbackReconcile } from '../agent-api/operations/give-feedback'
import {
  FEEDBACK_DRAFT_FAILURES,
  feedbackDraft,
  feedbackEdit,
  feedbackId,
  feedbackRef,
  feedbackSummary
} from '../feedback'
import { none, request } from './define'
import { operationRequest } from './operation-request'

const registration = v.pipe(v.number(), v.safeInteger(), v.minValue(1))
const dialog = v.strictObject({ registration })
const drafts = v.array(feedbackSummary)
const failed = v.strictObject({ reason: v.picklist([...FEEDBACK_DRAFT_FAILURES, 'feedback-closed']) })
const result = <Value extends v.GenericSchema>(value: Value) => v.union([v.strictObject({ value }), failed])

export const feedback = {
  /** Vor der ersten Eingabe schützt das Fenster auch ohne Ordner die laufende Bearbeitung. */
  open: request('feedback.open', {
    in: none,
    out: result(v.strictObject({ registration, drafts })),
    reads: true
  }),
  close: request('feedback.close', { in: dialog, out: v.boolean(), reads: true }),
  list: request('feedback.list', { in: dialog, out: result(drafts), reads: true }),
  read: request('feedback.read', {
    in: v.strictObject({ registration, id: feedbackId }),
    out: result(feedbackDraft),
    reads: true
  }),
  save: request('feedback.save', {
    in: v.strictObject({ registration, edit: feedbackEdit }),
    out: result(feedbackDraft)
  }),
  remove: request('feedback.remove', {
    in: v.strictObject({ registration, ref: feedbackRef }),
    out: result(v.literal(true))
  }),
  preview: operationRequest(feedbackPreview),
  publish: operationRequest(feedbackPublish),
  reconcile: operationRequest(feedbackReconcile)
}
