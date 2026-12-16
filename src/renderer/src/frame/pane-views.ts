import type { PaneId } from '../../../shared/pane'
import type { Content } from './layout'
import { gitDiffOf, gitRemoteBranchesOf, ticketCopyOf, worktreeFileOf } from './main-view'

/**
 * Die Datei aus einem Worktree, die ein Feld zeigt: die Kopie eines Tickets (worktree-management/23)
 * oder eine Datei zum Lesen (worktree-management/16). `key` wechselt mit Worktree und Pfad, damit
 * die Vorschau neu entsteht.
 */
export function worktreePreviewOf(content: Content | undefined) {
  const copy = ticketCopyOf(content)
  if (copy) return { ...copy, worktreeFile: false, key: `copy:${copy.worktree}:${copy.path}` }
  const file = worktreeFileOf(content)
  if (file) return { ...file, worktreeFile: true, key: `worktree:${file.worktree}:${file.path}` }
  return undefined
}

/** Was ein Feld aus der Git-Leiste zeigt: einen Diff (git/06) oder die Remote-Branches (git-integration/11). */
export function gitPaneOf(content: Content | undefined, pane: PaneId) {
  const diff = gitDiffOf(content)
  if (diff)
    return { kind: 'diff' as const, key: `diff:${JSON.stringify(diff.target)}`, props: { pane, target: diff.target } }
  if (gitRemoteBranchesOf(content)) return { kind: 'remote' as const, key: 'git-remote-branches', props: { pane } }
  return undefined
}
