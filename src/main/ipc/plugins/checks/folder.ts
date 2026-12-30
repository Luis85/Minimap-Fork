/** In welchem Ordner ein Aufrufer Checks meint (checks/13): Ein Agent im Worktree prüft seine eigene Arbeit. */
import type { CallerInEnvironment } from '../../../../shared/agent-api/caller'
import type { AbsolutePath } from '../../../../shared/brands'
import { worktreeRootOf } from '../../../../shared/git/worktrees'
import { sameFolder, type PathPlatform } from '../../../../shared/path-containment'
import type { PullReading } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { GitWorktrees } from '../../../ports/git'
import type { FolderOf } from './operations'

/** Der Ordner der Umgebung und ihre Worktrees. */
export const checkFolders =
  (worktrees: Pick<GitWorktrees, 'rootsOf'>) =>
  ({ environment }: Pick<CallerInEnvironment, 'environment'>): readonly AbsolutePath[] => [
    environment,
    ...(worktrees.rootsOf(environment) as readonly AbsolutePath[]).filter((root) => root !== environment)
  ]

/** Den genannten gibt es nur, wenn er der Ordner der Umgebung oder einer ihrer Worktrees ist. */
export const checkFolder =
  (worktrees: Pick<GitWorktrees, 'rootsOf'>, platform: PathPlatform): FolderOf =>
  (caller, worktree) => {
    const { environment } = caller
    const roots = worktrees.rootsOf(environment) as readonly AbsolutePath[]
    if (worktree !== undefined) return [environment, ...roots].find((path) => sameFolder(path, worktree, platform))
    const workdir = 'run' in caller ? caller.run?.workdir : undefined
    const own = workdir && worktreeRootOf(workdir, roots, platform)
    return roots.find((path) => path === own) ?? environment
  }

export interface PullPlaces {
  files: EnvironmentFiles
  pulls: Pick<PullReading, 'named'>
  foldersOf: (at: { environment: AbsolutePath }) => readonly AbsolutePath[]
}
/** Der Ordner, in dem der Branch dieses Pull Requests liegt (checks/21, 23). */
export async function pullPlace({ files, pulls, foldersOf }: PullPlaces, environment: AbsolutePath, pull: string) {
  for (const folder of foldersOf({ environment })) {
    const found = await pulls.named(files, folder, pull)
    if (found) return { folder, open: found.open }
  }
  return undefined
}
