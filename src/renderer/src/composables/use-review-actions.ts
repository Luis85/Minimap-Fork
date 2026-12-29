import { computed, getCurrentScope, shallowRef, watch } from 'vue'
import { useIndependentReviewStore } from '../stores/independent-review'
import type { ExtraChange } from '../../../shared/workflow/extra-changes'
import type { ExtraChanges } from './use-extra-changes'
import type { ReviewOverview } from '../../../shared/workflow/review-overview'
import type { Ticket } from '../../../shared/workflow/model'
import type { TicketNotes } from './use-ticket-notes'
import type { TicketChanges } from './use-ticket-changes'
import type { IndependentState } from '../../../shared/workflow/independent-review'
import { quickRuns, independentClear } from '../../../shared/workflow/quick-accept'

export interface ReviewContext {
  ticket: Ticket
  decision: ReviewOverview['decision']
  changes: TicketChanges
  notes: TicketNotes
  tab: string
  extras?: ExtraChanges | undefined
  openDiff?: ((item: ExtraChange) => void) | undefined
}

export function useReviewActions(context: ReviewContext) {
  const independent = useIndependentReviewStore()
  const running = computed(() => context.decision.reasons.includes('running') || independent.state?.state === 'running')
  // Solange davon etwas lädt, kann `quickRequest` noch nichts liefern, und die Abnahme fragt über den Dialog.
  const settling = computed(() => independent.loading || !!context.extras?.loading)
  const request = () => quickRequest(context, independent.state)
  /** Die Auswahl des zuletzt vollständig gezeigten Stands; ein erneutes Laden lässt sie stehen. */
  const offered = shallowRef(request())
  watch([settling, request] as const, ([loading, current]) => {
    if (!loading) offered.value = current
  })
  const scope = getCurrentScope()
  /** Wartet, bis nichts mehr lädt. Endet die Ansicht vorher, geht es nicht weiter. */
  const settled = () =>
    new Promise<void>((resolve) => {
      if (!settling.value) return resolve()
      scope?.run(() => watch(settling, () => resolve(), { once: true }))
    })
  return { running, settling, settled, offered, quickRequest: request }
}

/** Nur die eindeutige Auswahl darf der Hauptprozess noch einmal zur Schnellabnahme prüfen. */
function quickRequest(
  { ticket, decision, changes, notes, extras }: ReviewContext,
  independent: IndependentState | undefined
) {
  const detail = changes.details
  const worktree = changes.selected?.path
  if (
    !worktree ||
    changes.worktrees.length !== 1 ||
    !detail?.head ||
    detail.uncommitted?.length !== 0 ||
    'reason' in changes.summary
  )
    return
  if (!extras?.ready || extras.failed || extras.busy || extras.open.length) return
  if (!independentClear(independent, detail.head) || notes.notes.some((note) => note.status !== 'done')) return
  const runs = quickRuns(decision)
  if (!runs) return
  return { path: ticket.path, hash: ticket.hash, worktree, head: detail.head, runs }
}
