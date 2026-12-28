/** Gemeinsamer Bestand aller Rückmeldungen des Profils. Eine ID benennt genau einen Entwurf. */
import * as v from 'valibot'
import { feedbackDraft } from '../../shared/feedback'
import type { AtomicStore } from './atomic-store'

export const feedbackFile = v.strictObject({
  drafts: v.pipe(
    v.array(feedbackDraft),
    v.check((rows) => new Set(rows.map(({ id }) => id)).size === rows.length)
  )
})
export type FeedbackDraftStore = AtomicStore<v.InferOutput<typeof feedbackFile>>
