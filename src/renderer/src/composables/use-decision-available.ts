import { computed } from 'vue'
import { inReview } from '../../../shared/workflow/review-list'
import type { Ticket } from '../../../shared/workflow/model'
import { useWorkflowStateStore } from '../stores/workflow-state'

/** Abnehmen und Zurückgeben gibt es nur für ein offenes Ticket in der Prüfspalte eines aktiven Features. */
export function useDecisionAvailable(ticket: () => Ticket) {
  const state = useWorkflowStateStore()
  return computed(() => {
    const config = state.config
    const current = ticket()
    return !!config && !state.isSunset(current.feature) && inReview(current, config)
  })
}
