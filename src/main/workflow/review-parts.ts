import type { WorkflowProfile } from '../ports/workflow-profile'
import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import type { IndependentState } from '../../shared/workflow/independent-review'
import type { InboxCoordinator, InboxReadModel } from '../agent-inbox'
import type { SupplementaryData } from '../ports/supplementary-data'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git, GitReview, GitWorkflow, GitWorktrees } from '../ports/git'
import type { WindowRegistry } from '../ports/window-registry'
import type { Board } from './board'

/** Die Lesungen aus dem Worktree eines Tickets: Ansicht aus `worktrees`, Diff und Text aus `review` des Ports `Git`. */
export type ReviewTrees = Pick<GitWorktrees, 'details' | 'viewsOf'> & {
  reviewDiff: GitReview['diff']
  reviewText: GitReview['text']
}

/** Die Lesungen eines Tickets aus dem Port `Git` (architecture/134). */
export function reviewTreesOf({ worktrees, review }: Pick<Git, 'worktrees' | 'review'>): ReviewTrees {
  return { details: worktrees.details, viewsOf: worktrees.viewsOf, reviewDiff: review.diff, reviewText: review.text }
}
export interface ReturnSources {
  git?: Pick<GitWorkflow, 'changedFiles' | 'isMerged'>
  trees: ReviewTrees
  /** Die angenommenen Fassungen der Dateien eines Tickets (`file-reviews.json`). */
  review: Pick<GitReview, 'accepted'>
  sessions: (root: AbsolutePath) => Promise<Session[]>
  inbox: Pick<InboxReadModel, 'current'>
}

/** Was Rückgabe, schnelle Abnahme und Übernahme der Prüfung brauchen. Die Routen des Boards reichen ihre Teile durch. */
export interface ReviewParts {
  returnSources?: ReturnSources
  reviewBusy?: (root: AbsolutePath, path: string) => boolean | Promise<boolean>
  automaticReview?: { read(root: AbsolutePath, path: string): Promise<IndependentState> } | undefined
  inboxCoordinator?: Pick<InboxCoordinator, 'reviewRoot'> | undefined
  files: EnvironmentFiles
  board: Pick<Board, 'state'>
  workflows: WorkflowProfile
  appData: SupplementaryData
  registry: Pick<WindowRegistry, 'environmentOf'>
}
