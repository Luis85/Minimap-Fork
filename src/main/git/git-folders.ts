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
import type { GitFiles, SureKind } from '../ports/git-files'
import type { CheckoutView } from '../ports/repository-view'

interface GitFolders {
  /** Ob ein Pfad unter `root`, wie Git ihn nennt, in einem bekannten Git-Ordner liegt; einmal aufgelöst, für Listen. */
  under(root: string): Promise<(path: string) => boolean>
  /**
   * Die Frage beim Lesen einer Datei aus `root`: zu ist, was am wirklichen Ort außerhalb davon oder in einem Git-Ordner
   * liegt. Der Datei-Port stellt sie am geöffneten Ordner (`readingFiles`). `root` steht ab jetzt fest, wie die
   * bekannten Git-Ordner: Verglichen werden Kennungen ab dem geöffneten Ordner, darum zählt kein Tausch danach.
   */
  closedIn(root: string): Promise<ClosedAt>
}

interface FolderSources {
  files: Pick<GitFiles, 'sureKind' | 'realPath' | 'directoryId'>
  platform: PathPlatform
}

/** Woran auch Git einen Git-Ordner erkennt. */
const GIT_FOLDER: readonly (readonly [name: string, kind: SureKind])[] = [
  ['HEAD', 'file'],
  ['objects', 'directory'],
  ['refs', 'directory']
]

/** Löst die bekannten Git-Ordner gleich auf, vor jeder Frage: Später könnte an ihrem Pfad ein Verweis liegen. */
export async function createGitFolders(
  known: readonly (string | undefined)[],
  { files, platform }: FolderSources
): Promise<GitFolders> {
  const paths = pathRulesFor(platform)
  const real = async (path: string): Promise<string | undefined> => files.realPath?.(path)
  /** Die Kennung eines Ordners, auch hinter dem Griff der Tür: Mit `/.` am Ende zählt der Ordner, nicht der Verweis. */
  const idOf = async (folder: string): Promise<string | undefined> => files.directoryId?.(`${folder}/.`)
  const named = [...new Set(known.filter((folder) => folder !== undefined))]
  const places = await Promise.all(named.map(real))
  const ids = new Set(await Promise.all(places.map(async (place) => place && idOf(place))))
  /** Unter beiden Pfaden, dem genannten und dem wirklichen: Einer davon stimmt auch, wenn eben jemand tauschte. */
  const folders = [...new Set([...named, ...places.filter((place) => place !== undefined)])]
  /** Die bekannten Git-Ordner in `base`. Liegt `base` selbst in einem, führt kein Weg darin zu dessen `config`. */
  const knownIn = (base: string): string[] => folders.filter((folder) => containsPath(base, folder, platform))
  /** Könnte es ein Git-Ordner sein? Nein nur, wenn eines der drei sicher fehlt oder sicher etwas anderes ist. */
  async function looksLikeGit(folder: string): Promise<boolean> {
    const fits = GIT_FOLDER.map(async ([name, kind]) => {
      const found = (await files.sureKind?.(`${folder}/${name}`)) ?? 'unknown'
      return found === kind || found === 'unknown'
    })
    return !(await Promise.all(fits)).includes(false)
  }
  /**
   * Ist `opened` oder ein Ordner darüber, bis `base`, ein Git-Ordner, oder liegt `base` gar nicht darüber? Hinauf geht es
   * mit `..` ab dem geöffneten Ordner, nicht über seinen Pfad: Dort kann inzwischen etwas anderes liegen. Zu ist auch,
   * wovon sich eines davon nicht feststellen lässt.
   */
  async function shutAbove(opened: string, levels: number, baseId: string | undefined): Promise<boolean> {
    const chain = Array.from({ length: levels + 1 }, (_folder, up) => `${opened}${'/..'.repeat(up)}`)
    const [found, looks] = await Promise.all([Promise.all(chain.map(idOf)), Promise.all(chain.map(looksLikeGit))])
    return found.at(-1) !== baseId || looks.includes(true) || found.some((id) => id === undefined || ids.has(id))
  }
  return {
    async under(root) {
      const bases = [...new Set([root, (await real(root)) ?? root])]
      const inside = bases.flatMap((base) => knownIn(base).map((folder) => ({ base, folder })))
      return (path) => inside.some(({ base, folder }) => containsPath(folder, paths.join(base, path), platform))
    },
    async closedIn(root) {
      const base = await real(root)
      if (base === undefined) return async () => true
      const baseId = await idOf(base)
      const inside = knownIn(base)
      return async (path) => {
        // Der letzte Name bleibt, wie er ist: Einem Verweis dort folgt das Lesen nicht.
        const opened = paths.dirname(path)
        const folder = await real(opened)
        // Ohne Griff (macOS, Windows) ist der gefragte Pfad schon aufgelöst: Führt er woandershin, wurde eben getauscht.
        if (folder === undefined || (platform !== 'posix' && folder !== opened)) return true
        const target = paths.join(folder, paths.basename(path))
        if (!containsPath(base, target, platform) || !outsideGitFolder(paths.relative(base, target))) return true
        if (inside.some((git) => containsPath(git, target, platform))) return true
        const levels = paths.relative(base, folder).split(paths.sep).filter(Boolean).length
        return shutAbove(opened, levels, baseId)
      }
    }
  }
}

/**
 * `files` zum Lesen in einem Checkout: Prüfen und Lesen sind ein Griff, wie beim Datenordner (`guarded`). Ohne `closed`
 * (der Besitzer) der Port, wie er ist; ebenso eine Attrappe, die weder Datenordner noch `guarded` kennt. Die Liste der
 * Zugangsdaten zählt ab dem Checkout und ab `projects`.
 */
export function readingFiles<F extends KnowsDataFolder>(
  files: F,
  { closed, projects }: Pick<CheckoutView, 'closed' | 'projects'>
): F {
  if (!closed) return files
  const seen = files.guarded?.(closed, projects)
  if (!seen && files.dataFolder) throw new Error('guarded')
  return { ...files, ...seen }
}
