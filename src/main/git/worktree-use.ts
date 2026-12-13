/** Koordiniert Shell- und Sessionstarts mit dem Aufräumen an den bereits aufgelösten Ordnern. */
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'

interface Claim {
  path: string
}

function hold(claims: Set<Claim>, path: string): Disposable {
  const claim = { path }
  claims.add(claim)
  return { dispose: () => void claims.delete(claim) }
}

/** `realPath`: der kanonische Ordner eines Worktrees, wie das Aufräumen ihn reserviert (`worktree-removal.ts`). */
export function createWorktreeUse(
  platform: PathPlatform,
  realPath: (path: string) => Promise<string | undefined> = async () => undefined
) {
  const shells = new Set<Claim>()
  const cleanups = new Set<Claim>()

  /** Mehrere Shells dürfen im selben Ordner laufen. Aufräumen ist allein. */
  function reserveShellFolder(cwd: string): Disposable | undefined {
    if ([...cleanups].some(({ path }) => containsPath(path, cwd, platform))) return undefined
    return hold(shells, cwd)
  }

  return {
    reserveShellFolder,

    /** Shells und Sessions reservieren den kanonischen Ordner (worktree-management/22, 26). */
    async reserveWorktreeShell(path: string): Promise<Disposable | undefined> {
      return reserveShellFolder((await realPath(path)) ?? path)
    },

    reserveCleanup(root: string): Disposable | undefined {
      const overlapsCleanup = [...cleanups].some(
        ({ path }) => containsPath(path, root, platform) || containsPath(root, path, platform)
      )
      if (overlapsCleanup || [...shells].some(({ path }) => containsPath(root, path, platform))) return undefined
      return hold(cleanups, root)
    }
  }
}
