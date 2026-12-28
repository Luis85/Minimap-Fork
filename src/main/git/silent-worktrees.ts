/** Worktrees, die Minimap kennt, die Git in einem Blick aber nicht nannte (worktree-management/36). */
import type { WorktreeEntry } from '../../shared/git/worktree-output'
import type { WorktreeMemory } from './worktree-memory'

/**
 * Fehlt ein bekannter Worktree in der Liste (worktree-management/36)? Nur dann fragt der Blick, ob Git jeden nannte. Ist
 * sie vollständig, vergisst das Gedächtnis ihn. Sonst bleiben die Ordner, die der vorige Blick kannte: Ihre Sessions
 * gehören weiter zur Umgebung.
 */
export async function silentFolders(
  environmentPath: string,
  list: { linked: readonly WorktreeEntry[]; complete(): Promise<boolean> },
  memory: Pick<WorktreeMemory, 'knows' | 'knowsOther' | 'keepOnly'>,
  last: Readonly<Record<string, unknown>>
): Promise<string[] | undefined> {
  const paths = list.linked.map((entry) => entry.path)
  if (!memory.knowsOther(environmentPath, paths)) return undefined
  if (await list.complete()) return void memory.keepOnly(environmentPath, paths)
  return Object.keys(last).filter((path) => !paths.includes(path) && memory.knows(environmentPath, path))
}
