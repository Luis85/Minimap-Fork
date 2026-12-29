/**
 * Anwendungsfall „Worktrees und Prüfung lesen“ (git/12): Branch, Checkout und Worktrees als Strom, Einzelheiten, Commits
 * und Diffs eines Worktrees, der Prüfstand der Dateien eines Tickets, die zugelassene Einrichtung und die Vorschau auf
 * Aufräumen und verwaiste Einträge. Auch die Einträge aus dem Bereich `worktrees` trägt Git bei (E146); die Handler stehen
 * in `src/main/ipc/plugins/git/worktree-operations.ts`.
 */
import * as v from 'valibot'
import { CREDENTIAL_WORDS, defineOperation } from '../../agent-api/define-operation'
import { details, diff, reviewRequest, reviewView, worktreeDiffTarget, worktreePath } from '../../contract/git'
import {
  nothingAsked,
  watchedBranch,
  watchedCheckout,
  watchedWorktrees,
  type GitBranchStream,
  type GitCheckoutStream,
  type GitWorktreesStream
} from '../../contract/git-watch'
import {
  EXAMPLE_PATH,
  FAILED,
  FROM_LIST,
  PATHS,
  SHUT,
  UNKNOWN,
  gitCleanUpPreview,
  gitRemoveEntriesPreview,
  gitWorktreeCommit,
  readWorktrees,
  worktreeFound
} from '../../contract/worktree-operations'
import { fileReview, reviewScope } from '../../git/file-review'
import { markdownHeadText } from '../../git/markdown-object'
import { markdownPath } from '../../markdown-draft'

const review = {
  'unknown-worktree': 'absent',
  'unknown-base': 'absent',
  unreadable: 'other',
  binary: 'other',
  'too-large': 'other'
} as const

const REVIEW_WORDS =
  `${UNKNOWN}unknown-base: the branch it started from is not known. unreadable: not in the list, deleted, or not ` +
  'readable. binary: not a text. too-large: more than Minimap shows. '

export const gitWatchBranch = defineOperation({
  ...readWorktrees,
  id: 'git.watch-branch',
  kind: 'stream',
  input: nothingAsked,
  snapshot: watchedBranch,
  change: watchedBranch,
  reasons: {},
  description:
    'The branch checked out in the main folder of the environment, then again whenever it changes. Without a branch ' +
    `(detached HEAD) the short hash of the commit; null if the folder belongs to no repository. ${SHUT}`
}) satisfies GitBranchStream

export const gitWatchCheckout = defineOperation({
  ...readWorktrees,
  id: 'git.watch-checkout',
  kind: 'stream',
  input: nothingAsked,
  snapshot: watchedCheckout,
  change: watchedCheckout,
  reasons: {},
  description:
    'The state of the working copy in the main folder, then again whenever it changes: how many files are changed or ' +
    'in conflict, how many commits it is ahead of and behind its upstream (null without one), and a merge, rebase or ' +
    'similar that is under way. "checkout" is null without a repository or a usable Git. Read the files with ' +
    `git.working-state. ${SHUT}`
}) satisfies GitCheckoutStream

export const gitWatchWorktrees = defineOperation({
  ...readWorktrees,
  id: 'git.watch-worktrees',
  kind: 'stream',
  input: nothingAsked,
  snapshot: watchedWorktrees,
  change: watchedWorktrees,
  reasons: {},
  description:
    'The linked worktrees of the environment, then again whenever one changes: folder, branch, the branch it started ' +
    'from, the ticket or feature it belongs to, and its state (clean, dirty, ahead, merged, missing). "support" is ' +
    'none if the folder is not the main folder of a repository with commits, ' +
    `silent while Git does not answer: the list is empty then, and Minimap asks again. ${SHUT}`
}) satisfies GitWorktreesStream

export const gitWorktreeDetails = defineOperation({
  ...readWorktrees,
  id: 'git.worktree-details',
  input: v.strictObject({ path: v.nullable(worktreePath.entries.path) }),
  output: details,
  reasons: worktreeFound,
  description:
    'What happened in a worktree: the commits of its branch since it started, the files they changed, and what is not ' +
    'committed yet. "path" null means the main folder, which has only the last part. A part Git could not read is ' +
    `null. ${FROM_LIST}${PATHS}${UNKNOWN}${FAILED}${SHUT}`,
  example: { path: EXAMPLE_PATH }
})

export const gitWorktreeDiff = defineOperation({
  ...readWorktrees,
  id: 'git.worktree-diff',
  input: v.strictObject(worktreeDiffTarget.entries),
  output: diff,
  reasons: { ...worktreeFound, unlisted: 'absent', unreadable: 'other' },
  description:
    'The patch of one file of a worktree. "comparison.kind": branch (all its commits against where it started), ' +
    'uncommitted (the working copy against HEAD) or commit (with "hash"). "worktree" null means the main folder, only ' +
    `with uncommitted. "truncated": the patch was too long. ${PATHS}unlisted: that file did not change there. ` +
    `unreadable: a new file that cannot be read. ${UNKNOWN}${FAILED}${SHUT}${CREDENTIAL_WORDS}`,
  example: { worktree: EXAMPLE_PATH, comparison: { kind: 'branch' }, path: 'src/main.ts' }
})

export const gitReviewDiff = defineOperation({
  ...readWorktrees,
  id: 'git.review-diff',
  input: v.strictObject(reviewRequest.entries),
  output: reviewView,
  reasons: review,
  description:
    'The complete diff of one file of a worktree, line by line, never shortened, with a "stamp" that names exactly this ' +
    'version for a review. "source": committed (the branch against where it started) or open (not committed yet). ' +
    `${PATHS}${REVIEW_WORDS}${SHUT}${CREDENTIAL_WORDS}`,
  example: { path: EXAMPLE_PATH, file: 'src/main.ts', source: 'committed' }
})

export const gitWorktreeText = defineOperation({
  ...readWorktrees,
  id: 'git.worktree-text',
  input: v.strictObject(reviewRequest.entries),
  output: v.object({ text: v.string() }),
  reasons: review,
  description:
    'The current text of a file that changed in a worktree. "source" says in which list it stands: committed or open. ' +
    `${PATHS}${REVIEW_WORDS}${SHUT}${CREDENTIAL_WORDS}`,
  example: { path: EXAMPLE_PATH, file: 'src/main.ts', source: 'open' }
})

export const gitFileReview = defineOperation({
  ...readWorktrees,
  id: 'git.file-review',
  input: v.strictObject(reviewScope.entries),
  output: v.object({ accepted: fileReview.entries.accepted }),
  reasons: { unavailable: 'other' },
  description:
    'The files the reviewer of a ticket accepted, each with the "stamp" of the version; it still holds only if ' +
    'git.review-diff gives the same stamp. "ticket" is the path of the ticket from board.show, "worktree" the folder ' +
    `with its changes. unavailable: the review could not be read. ${SHUT}`,
  example: { ticket: '.scratch/shop/issues/01-cart.md', worktree: EXAMPLE_PATH }
})

export const gitMarkdownHead = defineOperation({
  ...readWorktrees,
  id: 'git.markdown-head',
  input: v.strictObject({ path: markdownPath }),
  output: markdownHeadText,
  reasons: {
    'no-repository': 'absent',
    'git-missing': 'absent',
    untracked: 'absent',
    'too-large': 'other',
    'not-text': 'other',
    unavailable: 'other'
  },
  description:
    'A Markdown file as it is in the last commit (HEAD). "path" is relative to the folder of the environment. ' +
    '"revision" names this version. no-repository: the environment belongs to no repository. git-missing: no usable ' +
    `Git. untracked: the last commit does not have it. unavailable: Git could not read it. ${SHUT}${CREDENTIAL_WORDS}`,
  example: { path: 'docs/README.md' }
})

export const gitSetupApproval = defineOperation({
  ...readWorktrees,
  id: 'git.setup-approval',
  input: nothingAsked,
  output: v.object({ commands: v.nullable(v.array(v.string())) }),
  reasons: {},
  description:
    'The commands the human allowed Minimap to run when it prepares a new worktree of this environment; null if none ' +
    'are allowed yet. They hold only while the project names exactly these.'
})

export const gitWorktreeOperations = [
  gitWatchBranch,
  gitWatchCheckout,
  gitWatchWorktrees,
  gitWorktreeDetails,
  gitWorktreeCommit,
  gitWorktreeDiff,
  gitReviewDiff,
  gitWorktreeText,
  gitFileReview,
  gitMarkdownHead,
  gitSetupApproval,
  gitCleanUpPreview,
  gitRemoveEntriesPreview
] as const
