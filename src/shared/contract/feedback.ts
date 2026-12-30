/** Dialog und lokale Entwürfe im Fenster (release/08). Jede fachliche Anfrage läuft über das Tor. */
import * as v from 'valibot'
import {
  feedbackPrepareRestart,
  feedbackPreview,
  feedbackPublish,
  feedbackReconcile,
  feedbackRestart
} from '../agent-api/operations/give-feedback'
import {
  FEEDBACK_DRAFT_FAILURES,
  feedbackDraft,
  feedbackId,
  feedbackInputFields,
  feedbackReceipt,
  feedbackRef,
  feedbackRegistration as registration,
  feedbackRemoval,
  feedbackSaveInput,
  feedbackSummary
} from '../feedback'
import { event, message, none, request } from './define'
import { operationRequest } from './operation-request'

const dialog = v.object({ registration })
// Ein laufender POST gehört zur Ansicht, weder zur Datei noch zur Antwort der Agenten-API.
const sending = v.optional(v.literal(true))
const drafts = v.array(v.object({ ...feedbackSummary.entries, sending }))
export type FeedbackRow = v.InferOutput<typeof drafts>[number]
const failed = v.object({ reason: v.picklist([...FEEDBACK_DRAFT_FAILURES, 'feedback-closed'] as const) })
const result = <Value extends v.GenericSchema>(value: Value) => v.union([v.object({ value }), failed])

// Der Router entfernt fremde Felder aus den Eingaben, das Tor sieht nur den Vertrag.
const ref = v.object(feedbackRef.entries)
const { sequence } = feedbackSaveInput.entries
const edit = v.object({
  ref: v.optional(v.union([ref, v.object({ after: sequence })])),
  fields: v.object(feedbackInputFields.entries)
})
const save = v.object({ registration, sequence, edit })
export type { FeedbackSave } from '../feedback'

export const feedback = {
  /** Auch der Weg zur Wiederherstellung ist nur bis zum Schließen des Dialogs gültig. */
  open: request('feedback.open', {
    in: none,
    out: v.union([
      v.object({ value: v.object({ registration, drafts, version: v.string() }) }),
      v.object({ reason: v.picklist(['feedback-corrupt', 'feedback-newer']), registration }),
      failed
    ]),
    reads: true
  }),
  close: request('feedback.close', { in: dialog, out: v.boolean(), reads: true }),
  /** Entwertet die stille Prüfung auch dann, wenn der Inhalt das Fenster nicht verlassen darf. */
  changed: message('feedback.changed', { in: dialog }),
  /** Anfang und Ende beziehen sich auf dieselbe, vor dem POST gesicherte Fassung. */
  sending: event('feedback.sending', v.object({ registration, ...feedbackRef.entries, sending: v.boolean() }), {
    role: 'state'
  }),
  list: request('feedback.list', { in: dialog, out: result(drafts), reads: true }),
  read: request('feedback.read', {
    in: v.object({ registration, id: feedbackId }),
    out: v.union([v.object({ value: feedbackDraft, unsaved: v.optional(feedbackReceipt), sending }), failed]),
    reads: true
  }),
  save: request('feedback.save', {
    in: save,
    out: result(feedbackDraft)
  }),
  remove: request('feedback.remove', {
    in: v.object({ registration, ref, confirmedIssue: feedbackRemoval.entries.confirmedIssue }),
    out: result(v.literal(true))
  }),
  prepareRestart: operationRequest(feedbackPrepareRestart),
  restart: operationRequest(feedbackRestart),
  preview: operationRequest(feedbackPreview),
  publish: operationRequest(feedbackPublish),
  reconcile: operationRequest(feedbackReconcile)
}
