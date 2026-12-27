/**
 * Sieht Git vor einer Aktion der Git-Leiste jeden Worktree (worktree-management/36)? `switch` und `branch -d` oder `-D`
 * lehnen einen Branch ab, der in einem anderen Worktree ausgecheckt ist, aber nur, wenn Git diesen Worktree lesen kann.
 * Verschweigt Git einen, checkte `switch` den Branch ein zweites Mal aus, und `branch` nähme ihn dem anderen weg.
 */
import type path from 'node:path'
import type { GitAction } from '../../shared/git/git-actions'
import { everyWorktreeListed } from '../../shared/git/worktree-completeness'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import type { PathPlatform } from '../../shared/path-containment'
import { output, type PanelRun } from './panel-run'

/** Diese Aktionen verlassen sich darauf, dass Git jeden ausgecheckten Branch kennt. */
const RELIES_ON_WORKTREES: readonly GitAction['kind'][] = ['switch', 'delete-branch']

/** Nein auch, wenn es sich nicht feststellen lässt. Andere Aktionen fragen Git nicht danach. */
export async function worktreesSettled(
  { cli, files, target }: Pick<PanelRun, 'cli' | 'files' | 'target'>,
  action: GitAction,
  paths: path.PlatformPath,
  platform: PathPlatform
): Promise<boolean> {
  if (!RELIES_ON_WORKTREES.includes(action.kind)) return true
  const { sureKind, namesIn, realPath } = files
  if (!sureKind || !namesIn || !realPath) return false
  const listing = output(await cli.listWorktrees(target.root))
  const [main, ...linked] = (listing && parseWorktreeList(listing)) || []
  if (!main) return false
  const facts = { readText: files.readText, sureKind, namesIn, realPath }
  // Der Git-Ordner steht schon fest, auch bei einem Submodul oder einem getrennten Git-Ordner.
  return everyWorktreeListed([{ ...main, path: target.gitDir }, ...linked], facts, paths, platform)
}
