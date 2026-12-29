/** Auch bei einer neueren oder beschädigten Datei muss der bisherige Versandstand erhalten bleiben. */
import * as v from 'valibot'
import { feedbackDraft } from '../../../shared/feedback'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { FeedbackDraftStore } from '../../ports/feedback-drafts'
import { jsonStore } from './atomic-store'

export const feedbackFile = v.strictObject({
  drafts: v.pipe(
    v.array(feedbackDraft),
    v.check((rows) => new Set(rows.map(({ id }) => id)).size === rows.length)
  )
})

export function jsonFeedbackDrafts(
  data: Pick<AppData, 'read' | 'update' | 'prepareFeedbackRestart'>
): FeedbackDraftStore {
  const store: FeedbackDraftStore = jsonStore(data, APP_FILES.feedbackDrafts, feedbackFile, (reason) =>
    reason === 'io' ? 'unavailable' : reason
  )
  return data.prepareFeedbackRestart ? { ...store, prepareRestart: data.prepareFeedbackRestart } : store
}
