import type { ExtraChange, ExtraChanges } from '../composables/use-extra-changes'
import type { ReviewOverview } from '../../../shared/workflow/review-overview'
import type { Ticket } from '../../../shared/workflow/model'
import type { ReviewNote } from '../../../shared/workflow/review-notes'
import type { TicketNotes } from '../composables/use-ticket-notes'
import type { TicketChanges } from '../composables/use-ticket-changes'
import type { IndependentState } from '../../../shared/workflow/independent-review'
import { quickRuns, independentClear } from '../../../shared/workflow/quick-accept'
import { m } from '../composables/use-i18n'

export interface ReviewContext {
  ticket: Ticket
  decision: ReviewOverview['decision']
  changes: TicketChanges
  notes: TicketNotes
  tab: string
  extras?: ExtraChanges | undefined
  openDiff?: ((item: ExtraChange) => void) | undefined
}

export function reviewStand({ changes }: ReviewContext) {
  const info = changes.details
  const pieces = [info?.head ?? changes.label]
  if (info?.uncommitted) pieces.push(m().workflow.delivery.changes(info.uncommitted.length))
  return pieces.join(' · ')
}
export function acceptanceWarnings(decision: ReviewOverview['decision'], notes: ReviewNote[]) {
  const { delivery, review } = m().workflow
  const warnings: string[] = []
  const open = decision.rows.filter((row) => !row.criterion.checked).length
  const { missing, stale, unknown } = decision.evidenceCounts
  if (!decision.rows.length) warnings.push(review.reason.empty)
  if (open) warnings.push(delivery.open(open))
  if (missing) warnings.push(delivery.missing(missing))
  if (stale) warnings.push(delivery.stale(stale))
  if (unknown) warnings.push(delivery.unknown(unknown))
  for (const reason of decision.reasons)
    if (!['open', 'missing', 'stale', 'unknown', 'empty'].includes(reason)) warnings.push(review.reason[reason])
  const drafts = notes.filter((note) => note.kind === 'draft').length
  if (notes.length > drafts) warnings.push(delivery.notes(notes.length - drafts))
  if (drafts) warnings.push(delivery.drafts(drafts))
  return warnings
}

/** Nur die eindeutige Auswahl darf der Hauptprozess noch einmal zur Schnellabnahme prüfen. */
export function quickRequest(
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
