/**
 * Drei Operationen `git.*` zur Verwaltung der Worktrees (git/12) und die Wörter, die sie mit den übrigen teilen: Die
 * Erweiterung Git trägt sie bei (`src/shared/plugins/git/worktree-operations.ts`, E146), das Fenster fragt sie aber über
 * die Einträge der Erweiterung Worktrees (`worktrees.ts`). Eine Erweiterung importiert keine andere, darum stehen sie hier.
 */
import * as v from 'valibot'
import { defineOperation } from '../agent-api/define-operation'
import { worktreePath } from './git'
import { nothingAsked } from './git-watch'
import { filledPath, fullHash } from './values'
import { cleanUpPreview, removeEntriesPreview, worktreeCommit } from './worktrees'

export const readWorktrees = { useCase: 'read-worktrees', access: 'see', effect: 'read', needsApp: true } as const
export const worktreeFound = { 'unknown-worktree': 'absent', 'git-failed': 'other' } as const
export const EXAMPLE_PATH = '/projects/shop.worktrees/cart'
const HASH = '3f9a1c0e5b7d2a4f6c8e0b1d3a5f7c9e2b4d6f80'
export const UNKNOWN = 'unknown-worktree: Git lists no such worktree for this environment. '
export const FAILED = 'git-failed: Git gave no readable answer. '
export const SHUT = 'outside-scope: the path is outside of this environment or only for the human. '
export const PATHS = 'Paths are relative to the top folder of the worktree. '
export const FROM_LIST = 'Take the path of the worktree from git.watch-worktrees. '

export const gitWorktreeCommit = defineOperation({
  ...readWorktrees,
  id: 'git.worktree-commit',
  input: v.strictObject({ worktree: filledPath, hash: fullHash }),
  output: worktreeCommit,
  reasons: { ...worktreeFound, unlisted: 'absent' },
  description:
    'The message without its first line and the files of one commit of a worktree. "hash" is a full hash from ' +
    `git.worktree-details. unlisted: the branch has no such commit since it started. ${UNKNOWN}${FAILED}${SHUT}`,
  example: { worktree: EXAMPLE_PATH, hash: HASH }
})

export const gitCleanUpPreview = defineOperation({
  ...readWorktrees,
  id: 'git.clean-up-preview',
  input: v.strictObject(worktreePath.entries),
  output: cleanUpPreview,
  reasons: worktreeFound,
  description:
    'What cleaning up a worktree would remove: its folder and branch, and the files in it that no commit has, ignored ' +
    `or untracked. Removes nothing. ${FROM_LIST}${UNKNOWN}${FAILED}${SHUT}`,
  example: { path: EXAMPLE_PATH }
})

export const gitRemoveEntriesPreview = defineOperation({
  ...readWorktrees,
  id: 'git.remove-entries-preview',
  input: nothingAsked,
  output: removeEntriesPreview,
  reasons: { 'not-main-folder': 'absent', 'git-failed': 'other' },
  description:
    'The worktrees Git still lists although their folder is gone, with their branches, which would stay. Removes ' +
    `nothing. not-main-folder: the environment is not the main folder of a repository. ${FAILED}${SHUT}`
})
