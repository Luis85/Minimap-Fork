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

/** Lässt aus einer Liste weg, was für den Aufrufer zu ist, unter jedem Namen; in derselben Folge. */
export type OpenRows = <T extends NamedFile>(files: readonly T[]) => Promise<T[]>

/** Was der Aufrufer in einem Checkout des Repositorys sieht (git/12): im Hauptordner oder in einem Worktree. */
interface CheckoutView {
  /** Ist diese Datei zu? `path`, wie Git sie in diesem Checkout nennt. */
  shut(path: string): Promise<boolean>
  /**
   * Nur Zeilen, deren Diff für ihn offen ist: Auch eine Datei fehlt, die im anderen Stand ein Ordner mit etwas
   * Gesperrtem war, denn Git zeigte ihn mit.
   */
  open: OpenRows
}

export interface RepositoryView {
  /** Sieht der Aufrufer alles? Dann ist nichts zu fragen und nichts wegzulassen. */
  readonly whole: boolean
  /** Ist diese Datei zu? `path` relativ zum obersten Ordner des Checkouts. */
  shut(path: string): Promise<boolean>
  /** Ist dieser Eintrag der Umgebung zu? `entry` relativ zu ihr, auch wenn sie nur ein Unterordner des Repositorys ist. */
  shutEntry(entry: string): Promise<boolean>
  /** Ist dieser Ordner zu, etwa der eines Worktrees? Voller Pfad. */
  shutFolder(folder: string): Promise<boolean>
  /** Nur die Dateien, die offen sind, unter jedem ihrer Namen; in derselben Folge. */
  open: OpenRows
  /** Die Sicht auf den Worktree in `folder`, mit `null` auf den Hauptordner; `undefined`, wenn der Ordner zu ist. */
  at(folder: string | null): Promise<CheckoutView | undefined>
}

/** So viele Dateien prüft die Sicht zugleich; ein Verzeichnisbaum nennt Zehntausende. */
const AT_ONCE = 64

const never = async (): Promise<boolean> => false
const everything: CheckoutView = { shut: never, open: async (files) => [...files] }
export const WHOLE_REPOSITORY: RepositoryView = {
  whole: true,
  ...everything,
  shutEntry: never,
  shutFolder: never,
  at: async () => everything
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

/** Die Zeilen, deren Diff nichts Gesperrtes zeigen kann: Git nimmt einen Pfad auch als den Ordner, der er einmal war. */
async function patchableOf<T extends NamedFile>(files: readonly T[], shut: RepositoryView['shut']): Promise<T[]> {
  const open = await openOf(files, shut)
  const kept = new Set<NamedFile>(open)
  const closed = files.filter((file) => !kept.has(file)).flatMap(({ path, from }) => (from ? [path, from] : [path]))
  if (!closed.length) return open
  const above = (name: string) => closed.some((one) => one.startsWith(`${name}/`))
  return open.filter(({ path, from }) => !above(path) && !(from && above(from)))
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
    return shutAt(places, path)
  }
  /** Ist die Datei an einem dieser Orte zu? */
  async function shutAt(folders: readonly string[], path: string): Promise<boolean> {
    for (const folder of folders) if (await rule?.closedInRepository(folder, path, viewer)) return true
    return false
  }
  async function at(folder: string | null): Promise<CheckoutView | undefined> {
    if (folder !== null && (await shutFolder(folder))) return undefined
    // Dieselbe Datei eines Worktrees zählt auch an ihrem Ort im Hauptordner. Der Hauptordner hat dazu seine Grenze.
    const closed = (path: string): Promise<boolean> => shutAt([folder ?? environment, ...places], path)
    const inside = folder === null ? async (path: string) => (await shut(path)) || closed(path) : closed
    return { shut: inside, open: (files) => patchableOf(files, inside) }
  }
  const shutEntry = (entry: string): Promise<boolean> =>
    shut(paths.relative(top, paths.join(environment, entry)).split(paths.sep).join('/'))
  return { whole: false, shut, shutEntry, shutFolder, open: (files) => openOf(files, shut), at }
}
