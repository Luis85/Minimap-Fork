/** Auch bei einer neueren oder beschädigten Datei muss der bisherige Versandstand erhalten bleiben. */
import * as v from 'valibot'
import { feedbackDraft, feedbackId } from '../../../shared/feedback'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { FeedbackDraftStore } from '../../ports/feedback-drafts'
import { jsonStore } from './atomic-store'

export const feedbackFile = v.pipe(
  v.strictObject({
    drafts: v.pipe(
      v.array(feedbackDraft),
      v.check((rows) => new Set(rows.map(({ id }) => id)).size === rows.length)
    ),
    ambiguous: v.exactOptional(v.array(feedbackId))
  }),
  v.check(({ drafts, ambiguous }) => {
    if (!ambiguous) return true
    // Jede Markierung gehört zu genau einem noch offenen Versuch, keine zu einer gelöschten Rückmeldung.
    const open = new Set(drafts.filter(({ status }) => status.kind === 'unclear').map(({ id }) => id))
    return ambiguous.every((id) => open.delete(id))
  })
)

export function jsonFeedbackDrafts(
  data: Pick<AppData, 'read' | 'update' | 'prepareFeedbackRestart'>
): FeedbackDraftStore {
  const store: FeedbackDraftStore = jsonStore(data, APP_FILES.feedbackDrafts, feedbackFile, (reason) =>
    reason === 'io' ? 'unavailable' : reason
  )
  return data.prepareFeedbackRestart ? { ...store, prepareRestart: data.prepareFeedbackRestart } : store
}
