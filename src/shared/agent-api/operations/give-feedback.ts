/** Rückmeldungen am Fenster (release/08). Jede fachliche Operation läuft über dasselbe Tor. */
import * as v from 'valibot'
import {
  feedbackDecision,
  feedbackDraft,
  feedbackId,
  feedbackPost,
  feedbackReceipt,
  feedbackRef,
  feedbackRegistration,
  feedbackRemoval,
  feedbackReview,
  feedbackSaveInput,
  feedbackSummary
} from '../../feedback'
import { defineOperation } from '../define-operation'

const feedback = {
  useCase: 'give-feedback',
  access: 'control',
  needsApp: true,
  callers: 'human',
  directWindow: true,
  wholeProfile: true,
  reasons: {
    'feedback-storage': 'other',
    'feedback-corrupt': 'other',
    'feedback-newer': 'other',
    'feedback-changed': 'conflict',
    'feedback-missing': 'absent',
    'feedback-locked': 'conflict',
    'feedback-busy': 'conflict'
  }
} as const

const github = {
  ...feedback,
  reasons: {
    ...feedback.reasons,
    'feedback-incomplete': 'other',
    'feedback-too-long': 'other',
    'feedback-title': 'other',
    'feedback-package-required': 'other',
    'feedback-send-clock': 'other',
    'feedback-check-clock': 'other',
    'feedback-wait': 'conflict',
    'gh-missing': 'absent',
    'signed-out': 'other',
    offline: 'other',
    'rate-limit': 'other',
    forbidden: 'other',
    unavailable: 'other',
    'account-changed': 'conflict',
    expired: 'other',
    unclear: 'other'
  }
} as const

const outcome = v.strictObject({ draft: feedbackDraft, unsaved: v.optional(feedbackReceipt) })
const windowOnly = 'For the human only, in the Minimap window: '

export const feedbackList = defineOperation({
  ...feedback,
  id: 'feedback.list',
  effect: 'read',
  input: v.strictObject({}),
  output: v.array(feedbackSummary),
  description: windowOnly + 'lists the feedback saved in this profile.'
})

export const feedbackRead = defineOperation({
  ...feedback,
  id: 'feedback.read',
  effect: 'read',
  input: v.strictObject({ id: feedbackId }),
  output: outcome,
  description: windowOnly + 'reads one draft and any receipt still waiting to be saved.'
})

export const feedbackSave = defineOperation({
  ...feedback,
  id: 'feedback.save',
  effect: 'write',
  input: feedbackSaveInput,
  output: feedbackDraft,
  description: windowOnly + 'saves the next edit of a draft in this profile.'
})

export const feedbackRemove = defineOperation({
  ...feedback,
  id: 'feedback.remove',
  effect: 'write',
  destructive: true,
  input: feedbackRemoval,
  output: v.literal(true),
  description: windowOnly + 'deletes one local entry. A published issue stays on GitHub.'
})

const restart = {
  ...feedback,
  reasons: { ...feedback.reasons, expired: 'other' }
} as const
const registration = feedbackRegistration
const path = v.pipe(v.string(), v.nonEmpty())

export const feedbackPrepareRestart = defineOperation({
  ...restart,
  id: 'feedback.prepare-restart',
  effect: 'read',
  input: v.strictObject({ registration }),
  output: v.variant('kind', [
    v.strictObject({ kind: v.literal('move'), path }),
    v.strictObject({
      kind: v.literal('backup'),
      path,
      source: path,
      token: feedbackId,
      reason: v.picklist(['feedback-corrupt', 'feedback-newer'])
    })
  ]),
  description: windowOnly + 'checks which unreadable feedback file needs confirmation to be set aside.'
})

export const feedbackRestart = defineOperation({
  ...restart,
  id: 'feedback.restart',
  effect: 'write',
  input: v.strictObject({ registration, token: feedbackId }),
  output: v.literal(true),
  description: windowOnly + 'sets the confirmed feedback file aside without deleting it.'
})

export const feedbackPreview = defineOperation({
  ...github,
  id: 'feedback.preview',
  effect: 'read',
  input: feedbackRef,
  output: v.strictObject({ token: feedbackId, post: feedbackPost }),
  description: windowOnly + 'shows the exact issue and GitHub account for one saved revision.'
})

export const feedbackPublish = defineOperation({
  ...github,
  id: 'feedback.publish',
  effect: 'write',
  input: v.strictObject({ ...feedbackRef.entries, token: feedbackId }),
  output: outcome,
  description: windowOnly + 'publishes the confirmed preview once as a public issue in MichaelKayos/Minimap.'
})

export const feedbackReconcile = defineOperation({
  ...github,
  id: 'feedback.reconcile',
  effect: 'write',
  input: v.strictObject({ ...feedbackRef.entries, decision: v.exactOptional(feedbackDecision) }),
  output: v.strictObject({ ...outcome.entries, review: v.optional(feedbackReview) }),
  description: windowOnly + 'lists possible issues or checks an explicit choice without sending again.'
})

/** Die Feedback-Operationen in der Reihenfolge des Kernkatalogs. */
export const feedbackOperations = [
  feedbackList,
  feedbackRead,
  feedbackSave,
  feedbackRemove,
  feedbackPrepareRestart,
  feedbackRestart,
  feedbackPreview,
  feedbackPublish,
  feedbackReconcile
] as const
