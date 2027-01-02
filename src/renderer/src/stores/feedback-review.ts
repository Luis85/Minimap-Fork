/** Die letzte Suche im Feedbackdialog gilt nur für die angezeigte Fassung dieser Anmeldung (release/08). */
import { computed, shallowRef } from 'vue'
import { refOf, type FeedbackDecision, type FeedbackRef, type FeedbackReview } from '../../../shared/feedback'
import type { createLocalFeedback } from './feedback-drafts'

type Offer = FeedbackRef & { registration: number; review: FeedbackReview }

export function createFeedbackReview({ registration, draft }: ReturnType<typeof createLocalFeedback>) {
  const selection = shallowRef<Offer>()
  const review = computed(() => {
    const offer = selection.value
    const row = draft.value
    if (!offer || offer.registration !== registration.value || row?.status.kind !== 'unclear') return
    if (row.id === offer.id && row.revision === offer.revision) return offer.review
  })

  function offer(ref: FeedbackRef, result: FeedbackReview) {
    const active = registration.value
    if (active) selection.value = { ...refOf(ref), registration: active, review: result }
  }

  function accepts(choice: FeedbackDecision) {
    const current = review.value
    if (!current || current.token !== choice.token) return false
    if (choice.kind === 'none') return current.canRelease
    return current.candidates.some((item) => item.number === choice.number && item.own && !item.assigned)
  }

  function clear() {
    selection.value = undefined
  }

  return { review, offer, accepts, clear }
}
