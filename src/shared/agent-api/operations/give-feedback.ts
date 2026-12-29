/** Öffentliche Rückmeldung an Minimap (release/08). Nur ein Mensch am Fenster kann den Versand bestätigen. */
import * as v from 'valibot'
import { feedbackAccount, feedbackDraft, feedbackId, feedbackIssue, feedbackPost, feedbackRef } from '../../feedback'
import { defineOperation } from '../define-operation'

const feedback = {
  useCase: 'give-feedback',
  access: 'control',
  needsApp: true,
  callers: 'human',
  wholeProfile: true,
  reasons: {
    'feedback-storage': 'other',
    'feedback-corrupt': 'other',
    'feedback-newer': 'other',
    'feedback-changed': 'conflict',
    'feedback-missing': 'absent',
    'feedback-locked': 'conflict',
    'feedback-busy': 'conflict',
    'feedback-incomplete': 'other',
    'feedback-too-long': 'other',
    'gh-missing': 'absent',
    'signed-out': 'other',
    offline: 'other',
    'rate-limit': 'other',
    forbidden: 'other',
    unavailable: 'other',
    'account-changed': 'conflict',
    ambiguous: 'other',
    expired: 'other',
    unclear: 'other'
  }
} as const

const receipt = v.strictObject({ issue: feedbackIssue, postedBy: v.optional(feedbackAccount) })
const outcome = v.strictObject({ draft: feedbackDraft, unsaved: v.optional(receipt) })
const windowOnly = 'For the human only, in the Minimap window: '

export const feedbackPreview = defineOperation({
  ...feedback,
  id: 'feedback.preview',
  effect: 'read',
  input: feedbackRef,
  output: v.strictObject({ token: feedbackId, post: feedbackPost }),
  description: windowOnly + 'shows the exact issue and GitHub account for one saved revision.'
})

export const feedbackPublish = defineOperation({
  ...feedback,
  id: 'feedback.publish',
  effect: 'write',
  input: v.strictObject({ ...feedbackRef.entries, token: feedbackId }),
  output: outcome,
  description: windowOnly + 'publishes the confirmed preview once as a public issue in MichaelKayos/Minimap.'
})

export const feedbackReconcile = defineOperation({
  ...feedback,
  id: 'feedback.reconcile',
  effect: 'write',
  input: feedbackRef,
  output: outcome,
  description: windowOnly + 'checks a submission with an unknown outcome and records the result without sending again.'
})
