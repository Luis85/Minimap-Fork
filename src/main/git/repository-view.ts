/**
 * Was ein Aufrufer in einem Repository sehen darf (git/08, agenten-zugriff/65, E278). Der Besitzer sieht alles. Für jeden
 * anderen fehlt, was in Minimaps Datenordner liegt, auch in einem früheren Stand, am Ort im Hauptordner und unter dem
 * alten Namen einer Umbenennung, dazu alles außerhalb seiner Umgebung: Ist sie nur ein Unterordner des Repositorys, gilt
 * seine Stufe nicht für den Rest.
 */
import { isOwner } from '../../shared/agent-api/caller'
import { gitCommonDirOf, locateGit, repositoryRootOf } from '../../shared/git/git-location'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import type { DataFolder, PathCaller } from '../ports/data-folder'
import type { GitFiles } from '../ports/git-files'

/** Eine Datei, wie Git sie nennt: relativ zum obersten Ordner, bei Umbenennung mit dem alten Namen. */
interface NamedFile {
  path: string
  from?: string | null
}

export interface RepositoryView {
  /** Sieht der Aufrufer alles? Dann ist nichts zu fragen und nichts wegzulassen. */
  readonly whole: boolean
  /** Ist diese Datei zu? `path` relativ zum obersten Ordner des Checkouts. */
  shut(path: string): Promise<boolean>
  /** Ist dieser Ordner zu, etwa der eines Worktrees? Voller Pfad. */
  shutFolder(folder: string): Promise<boolean>
  /** Nur die Dateien, die offen sind, unter jedem ihrer Namen; in derselben Folge. */
  open<T extends NamedFile>(files: readonly T[]): Promise<T[]>
}

/** So viele Dateien prüft die Sicht zugleich; ein Verzeichnisbaum nennt Zehntausende. */
const AT_ONCE = 64

const never = async (): Promise<boolean> => false
export const WHOLE_REPOSITORY: RepositoryView = {
  whole: true,
  shut: never,
  shutFolder: never,
  open: async (files) => [...files]
}

/** Lässt die Dateien weg, von denen ein Name zu ist. */
async function openOf<T extends NamedFile>(files: readonly T[], shut: RepositoryView['shut']): Promise<T[]> {
  const left: T[] = []
  for (let at = 0; at < files.length; at += AT_ONCE) {
    const batch = files.slice(at, at + AT_ONCE)
    const closed = await Promise.all(
      batch.map(async ({ path, from }) => (await shut(path)) || (!!from && (await shut(from))))
    )
    left.push(...batch.filter((_, index) => !closed[index]))
  }
  return left
}

interface ViewSources {
  files: GitFiles
  platform: PathPlatform
}

/** Der Git-Ordner eines Funds und der gemeinsame; beide können über einen Verweis anderswo liegen. */
async function gitFoldersOf(found: { folder: string; gitDir: string | undefined }, sources: ViewSources) {
  const common = await gitCommonDirOf(found, sources.files, pathRulesFor(sources.platform))
  return [found.gitDir, common].filter((folder) => folder !== undefined)
}

/** Die Sicht von `viewer` auf das Repository von `environment`; `undefined`, wenn es für ihn ganz zu ist. */
export async function repositoryView(
  environment: string,
  sources: ViewSources,
  viewer: PathCaller
): Promise<RepositoryView | undefined> {
  if (isOwner(viewer)) return WHOLE_REPOSITORY
  const paths = pathRulesFor(sources.platform)
  const rule: DataFolder | undefined = sources.files.dataFolder
  const shutFolder = async (folder: string) => (await rule?.closed(folder, viewer)) === true
  if (await shutFolder(environment)) return undefined
  const found = await locateGit(environment, sources.files, paths).catch(() => undefined)
  if (found) for (const folder of await gitFoldersOf(found, sources)) if (await shutFolder(folder)) return undefined
  const top = found?.folder ?? environment
  // Dieselbe Datei liegt je Worktree anderswo; es zählt auch ihr Ort im Hauptordner.
  const places = [...new Set([top, found ? repositoryRootOf(found, paths.sep) : top])]
  async function shut(path: string): Promise<boolean> {
    if (!containsPath(environment, paths.join(top, path), sources.platform)) return true
    for (const place of places) if (await rule?.closedInRepository(place, path, viewer)) return true
    return false
  }
  return { whole: false, shut, shutFolder, open: (files) => openOf(files, shut) }
}
