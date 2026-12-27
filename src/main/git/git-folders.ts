/**
 * Die Git-Ordner eines Repositorys bleiben für jeden außer dem Besitzer zu, auch wenn sie nicht `.git` heißen (git/08):
 * Dort stehen Zugangsdaten (`config`) und das Reflog. Bekannt sind der Git-Ordner des Checkouts und der gemeinsame
 * (`locateGit`, `gitCommonDirOf`); beim Lesen zählt dazu jeder Ordner, der wie einer aussieht, etwa ein nacktes
 * Repository im Projekt.
 */
import { outsideGitFolder } from '../../shared/git/explore'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import type { ClosedAt, KnowsDataFolder } from '../ports/data-folder'
import type { GitFiles } from '../ports/git-files'

interface GitFolders {
  /** Ob ein Pfad unter `root`, wie Git ihn nennt, in einem bekannten Git-Ordner liegt; einmal aufgelöst, für Listen. */
  under(root: string): Promise<(path: string) => boolean>
  /**
   * Die Frage beim Lesen einer Datei aus `root`: zu ist, was am wirklichen Ort außerhalb davon oder in einem Git-Ordner
   * liegt. Der Datei-Port stellt sie am geöffneten Ordner (`readingFiles`), darum zählt kein Tausch danach.
   */
  closedIn(root: string): ClosedAt
}

interface FolderSources {
  files: Pick<GitFiles, 'kind' | 'realPath'>
  platform: PathPlatform
}

export function createGitFolders(
  known: readonly (string | undefined)[],
  { files, platform }: FolderSources
): GitFolders {
  const paths = pathRulesFor(platform)
  const folders = [...new Set(known.filter((folder) => folder !== undefined))]
  const real = async (path: string): Promise<string | undefined> => files.realPath?.(path)
  /** Die bekannten Git-Ordner in `base`. Liegt `base` selbst in einem, führt kein Weg darin zu dessen `config`. */
  async function knownIn(base: string): Promise<string[]> {
    const found = await Promise.all(folders.map(async (folder) => (await real(folder)) ?? folder))
    return found.filter((folder) => containsPath(base, folder, platform))
  }
  /** Woran auch Git einen Git-Ordner erkennt. */
  async function looksLikeGit(folder: string): Promise<boolean> {
    const kinds = await Promise.all(['HEAD', 'objects', 'refs'].map((name) => files.kind(paths.join(folder, name))))
    return kinds.join(' ') === 'file directory directory'
  }
  async function anyLooksLikeGit(base: string, folder: string): Promise<boolean> {
    for (let at = folder; containsPath(base, at, platform); at = paths.dirname(at)) {
      if (await looksLikeGit(at)) return true
      if (paths.dirname(at) === at) break
    }
    return false
  }
  return {
    async under(root) {
      const base = (await real(root)) ?? root
      const inside = await knownIn(base)
      if (!inside.length) return () => false
      return (path) => inside.some((folder) => containsPath(folder, paths.join(base, path), platform))
    },
    closedIn: (root) => async (path) => {
      // Der letzte Name bleibt, wie er ist: Einem Verweis dort folgt das Lesen nicht.
      const [base, folder] = await Promise.all([real(root), real(paths.dirname(path))])
      if (base === undefined || folder === undefined) return true
      const target = paths.join(folder, paths.basename(path))
      if (!containsPath(base, target, platform) || !outsideGitFolder(paths.relative(base, target))) return true
      if ((await knownIn(base)).some((git) => containsPath(git, target, platform))) return true
      return anyLooksLikeGit(base, folder)
    }
  }
}

/**
 * `files` zum Lesen in einem Checkout: Prüfen und Lesen sind ein Griff, wie beim Datenordner (`guarded`). Ohne `closed`
 * (der Besitzer) der Port, wie er ist; ebenso eine Attrappe, die weder Datenordner noch `guarded` kennt.
 */
export function readingFiles<F extends KnowsDataFolder>(files: F, closed: ClosedAt | undefined): F {
  if (!closed) return files
  const seen = files.guarded?.(closed)
  if (!seen && files.dataFolder) throw new Error('guarded')
  return { ...files, ...seen }
}
