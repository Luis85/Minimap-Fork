/**
 * Was ein Aufrufer in einem Repository sehen darf (git/08, agenten-zugriff/65, E278). Der Besitzer sieht alles. Für jeden
 * anderen fehlt, was in Minimaps Datenordner liegt, auch in einem früheren Stand, am Ort im Hauptordner und unter dem
 * alten Namen einer Umbenennung, dazu alles außerhalb seiner Umgebung: Ist sie nur ein Unterordner des Repositorys, gilt
 * seine Stufe nicht für den Rest.
 */
import { isOwner } from '../../shared/agent-api/caller'
import { gitCommonDirOf, locateGit, mainFolderOf } from '../../shared/git/git-location'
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

/**
 * Die Ordner, an denen eine Datei des Repositorys zählt: Dieselbe Datei liegt je Worktree anderswo, darum auch ihr Ort im
 * Hauptordner. `undefined`, wenn ein Git-Ordner zu ist (er kann über einen Verweis anderswo liegen) oder wenn der
 * Hauptordner nicht feststeht: Dann ließe sich eine Datei aus dem Datenordner nicht erkennen.
 */
async function placesOf(
  environment: string,
  { files, platform }: ViewSources,
  shutFolder: RepositoryView['shutFolder']
): Promise<{ top: string; places: string[] } | undefined> {
  const paths = pathRulesFor(platform)
  const found = await locateGit(environment, files, paths).catch(() => undefined)
  if (!found) return { top: environment, places: [environment] }
  const common = await gitCommonDirOf(found, files, paths)
  for (const folder of [found.gitDir, common]) if (folder !== undefined && (await shutFolder(folder))) return undefined
  const main = mainFolderOf(found, common, paths)
  return main === undefined ? undefined : { top: found.folder, places: [...new Set([found.folder, main])] }
}

/**
 * Die Sicht von `viewer` auf das Repository von `environment`; `undefined`, wenn es für ihn ganz zu ist, auch in einem
 * Worktree, dessen Hauptordner nicht feststeht.
 */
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
  const located = await placesOf(environment, sources, shutFolder)
  if (!located) return undefined
  const { top, places } = located
  async function shut(path: string): Promise<boolean> {
    if (!containsPath(environment, paths.join(top, path), sources.platform)) return true
    for (const place of places) if (await rule?.closedInRepository(place, path, viewer)) return true
    return false
  }
  return { whole: false, shut, shutFolder, open: (files) => openOf(files, shut) }
}
