/**
 * Was ein Fenster über Worktrees, Prüfung und Einrichtung liest (git/12) und aus einem Worktree zeigt (git/13): je
 * Eintrag die Operation `git.*` am Tor, in der Antwortform, die die Oberfläche kennt. Beim Fenster bleiben zwei Dinge:
 * die Leseposition der Prüfung (E122) und der Wunsch nach dem nächsten Blick (`git.looked`).
 */
import type * as v from 'valibot'
import type { git } from '../../../../../shared/contract/git'
import {
  MARKDOWN_HEAD_REASONS,
  WORKTREE_DIFF_READ_REASONS,
  WORKTREE_FOUND_REASONS
} from '../../../../../shared/git/worktree-reasons'
import { REVIEW_REASONS } from '../../../../../shared/git/review-diff'
import { gitShowWorktreeFile } from '../../../../../shared/plugins/git/show-operations'
import {
  gitFileReview,
  gitMarkdownHead,
  gitReviewDiff,
  gitSetupApproval,
  gitWorktreeDetails,
  gitWorktreeDiff,
  gitWorktreeText
} from '../../../../../shared/plugins/git/worktree-operations'
import type { GitCheckoutWatch, Worktrees } from '../../../../git'
import type { WindowConnection } from '../../../../ports/connection'
import type { ReviewProfile } from '../../../../ports/review-profile'
import type { AgentOperationParts } from '../../../routes/agent-operations'
import { askInWords } from '../../../routes/gate-answers'

export interface GitLookUpParts {
  /** Womit das Fenster seine Operationen am Tor fragt (git/08). */
  operations: AgentOperationParts
  reviews: Pick<ReviewProfile['files'], 'read'>
  checkouts: Pick<GitCheckoutWatch, 'announceNextLook'>
  worktrees: Pick<Worktrees, 'announceNextLook'>
}

/** Die Gründe der Prüfung heißen im Fenster wie im Katalog. */
const REVIEW_WORDS = Object.fromEntries(REVIEW_REASONS.map((reason) => [reason, reason])) as {
  [Reason in (typeof REVIEW_REASONS)[number]]: Reason
}

/** Die Gründe beim Zeigen einer Datei; das Fenster sagt zu Worktree und Datei dasselbe. */
const SHOW_WORDS = { unknown: 'unknown-worktree', missing: 'not-found', closed: 'no-window' } as const

type Diff = v.InferOutput<typeof git.worktreeDiff.input>

export function gitLookUps({ operations, reviews, checkouts, worktrees }: GitLookUpParts) {
  const { registry, scopeOf } = operations
  const fileReview = askInWords(
    operations,
    gitFileReview,
    { unavailable: 'unavailable', nowhere: 'no-environment' },
    'nowhere'
  )
  const markdownHead = askInWords(operations, gitMarkdownHead, MARKDOWN_HEAD_REASONS, 'noRepository')
  const reviewDiff = askInWords(operations, gitReviewDiff, REVIEW_WORDS, 'unknown-worktree')
  const worktreeText = askInWords(operations, gitWorktreeText, REVIEW_WORDS, 'unknown-worktree')
  const worktreeDiff = askInWords(operations, gitWorktreeDiff, WORKTREE_DIFF_READ_REASONS, 'unknown')
  const setupApproval = askInWords(operations, gitSetupApproval, { nowhere: 'no-environment' }, 'nowhere')
  const showFile = askInWords(operations, gitShowWorktreeFile, SHOW_WORDS, 'unknown')
  /** Der Wert ohne die Marke `ok` oder nur der Grund. */
  const bare = <T extends { ok: true }, Reason>(answer: T | { ok: false; reason: Reason }) => {
    if (!answer.ok) return { reason: answer.reason }
    const { ok: _ok, ...value } = answer
    return value
  }
  return {
    fileReview: async (scope: v.InferOutput<typeof git.fileReview.input>, sender: WindowConnection) => {
      const answer = await fileReview(scope, sender)
      if (!answer.ok) return answer.reason === 'nowhere' ? null : { reason: answer.reason }
      const root = registry.environmentOf(sender)?.path
      const saved = root ? reviews.read(root, scope) : null
      return saved && 'position' in saved ? { accepted: answer.accepted, position: saved.position } : saved
    },
    markdownHead: async (path: string, sender: WindowConnection) => bare(await markdownHead({ path }, sender)),
    reviewDiff: async (input: v.InferOutput<typeof git.reviewDiff.input>, sender: WindowConnection) =>
      bare(await reviewDiff(input, sender)),
    worktreeText: async (input: v.InferOutput<typeof git.worktreeText.input>, sender: WindowConnection) =>
      bare(await worktreeText(input, sender)),
    worktreeDetails: askInWords(operations, gitWorktreeDetails, WORKTREE_FOUND_REASONS, 'unknown'),
    async worktreeDiff(target: Diff, sender: WindowConnection) {
      const environment = registry.environmentOf(sender)
      // Ihr Inhalt ändert sich, ohne dass die Listen der Beobachter es zeigen. Vor dem Lesen, damit keine Änderung dazwischenfällt.
      if (environment && target.comparison.kind === 'uncommitted')
        (target.worktree === null ? checkouts : worktrees).announceNextLook(environment.path, sender, scopeOf)
      return worktreeDiff(target, sender)
    },
    /** In einem Feld dieses Fensters; schließt es dabei, gilt die Frage nicht mehr. */
    async showWorktreeFile(input: v.InferOutput<typeof git.showWorktreeFile.input>, sender: WindowConnection) {
      const answer = await showFile({ ...input, window: sender.id }, sender)
      if (answer.ok) return { kind: answer.outcome }
      return { kind: answer.reason === 'closed' ? ('stale' as const) : ('unknown' as const) }
    },
    async setupApproval(_input: unknown, sender: WindowConnection) {
      const answer = await setupApproval({}, sender)
      return answer.ok && answer.commands ? { commands: answer.commands } : {}
    }
  }
}
