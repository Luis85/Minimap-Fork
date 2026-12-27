/** Ob eine angeforderte Prüfung noch zum Board passt: Wiederholen und Prüfläufe im Hintergrund fragen vor jedem Start. */
import type { AbsolutePath } from '../../../shared/brands'
import { columnOf, isReviewColumn } from '../../../shared/workflow/board'
import type { Ticket } from '../../../shared/workflow/model'
import { matchesRepeat, planIndexes, type RepeatInput } from '../../../shared/workflow/repeat-check'
import { workflowConfigOf } from '../follow'
import type { RunParts } from './run-parts'

type ReviewParts = Pick<RunParts, 'board' | 'boardConfig' | 'files' | 'git'>

/** Der geprüfte Commit im Worktree des Tickets; nichts ohne Lesung. */
export async function reviewedHead(parts: Pick<RunParts, 'git'>, environment: AbsolutePath, item: Ticket) {
  const head = await parts.git.review?.head(environment, item)
  return head && 'value' in head ? head.value : undefined
}

const requested = (item: Ticket, input: RepeatInput) =>
  !!matchesRepeat(item, input) && planIndexes(item, input.index)[0] === input.index

/** Steht das Ticket noch in der Prüfspalte, mit diesem Inhalt, diesem Plan und diesem Commit? */
export async function currentReview(parts: ReviewParts, environment: AbsolutePath, input: RepeatInput) {
  const { board } = parts
  if (!board) return false
  const config = await workflowConfigOf(parts, environment)
  const snapshot = await board.read(environment, config.root)
  const item = snapshot.tickets.find((t) => t.path === input.path && isReviewColumn(columnOf(t, config), config))
  return !!item && requested(item, input) && (await reviewedHead(parts, environment, item)) === input.head
}
