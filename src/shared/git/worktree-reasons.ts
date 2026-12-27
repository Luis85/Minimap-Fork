/**
 * Die Gründe der Fensterantworten zu Worktrees und Markdown als Gründe der Operationen `git.*` (git/12): links das Wort,
 * das die Oberfläche kennt, rechts der Grund im Katalog der Agenten-API, mit Bindestrich.
 */
import type { MarkdownHead } from './markdown-object'
import type { WorktreeCommitReason, WorktreeDetailsReason } from './worktree-details'
import type { WorktreeDiffReason } from './worktree-diff'

/** Einzelheiten und die Vorschau auf das Aufräumen. */
export const WORKTREE_FOUND_REASONS = {
  unknown: 'unknown-worktree',
  git: 'git-failed'
} as const satisfies Readonly<Record<WorktreeDetailsReason, string>>

/** Ein Commit eines Worktrees. */
export const WORKTREE_COMMIT_READ_REASONS = {
  ...WORKTREE_FOUND_REASONS,
  unlisted: 'unlisted'
} as const satisfies Readonly<Record<WorktreeCommitReason, string>>

/** Der Diff einer Datei. */
export const WORKTREE_DIFF_READ_REASONS = {
  ...WORKTREE_COMMIT_READ_REASONS,
  unreadable: 'unreadable'
} as const satisfies Readonly<Record<WorktreeDiffReason, string>>

/** Die Vorschau auf verwaiste Einträge: Hier ist mit `unknown` die Umgebung gemeint. */
export const REMOVE_ENTRIES_READ_REASONS = { unknown: 'not-main-folder', git: 'git-failed' } as const

/** Die Fassung einer Markdown-Datei in HEAD. */
export const MARKDOWN_HEAD_REASONS = {
  noRepository: 'no-repository',
  noGit: 'git-missing',
  untracked: 'untracked',
  tooLarge: 'too-large',
  notText: 'not-text',
  unavailable: 'unavailable'
} as const satisfies Readonly<Record<Extract<MarkdownHead, { reason: string }>['reason'], string>>
