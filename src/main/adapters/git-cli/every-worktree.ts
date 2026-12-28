/** Nennt eine Liste von `git worktree list` jeden Worktree (worktree-management/36)? Für die Befehle der Pull Requests. */
import path from 'node:path'
import { everyWorktreeListed } from '../../../shared/git/worktree-completeness'
import type { WorktreeEntry } from '../../../shared/git/worktree-output'
import { nodeGitFiles } from '../node-files/git-files'
import { pathPlatform } from '../platform'

export const namesEveryWorktree = (rows: readonly WorktreeEntry[]): Promise<boolean> =>
  everyWorktreeListed(rows, nodeGitFiles, path, pathPlatform)
