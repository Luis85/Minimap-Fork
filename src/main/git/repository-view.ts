/**
 * Was ein Aufrufer in einem Repository sehen darf (git/08, agenten-zugriff/65, E278). Der Besitzer sieht alles. Für jeden
 * anderen fehlt, was in Minimaps Datenordner liegt, auch in einem früheren Stand, am Ort im Hauptordner und unter dem
 * alten Namen einer Umbenennung, dazu die Git-Ordner selbst, gleich wie sie heißen, und alles außerhalb seiner Umgebung:
 * Ist sie nur ein Unterordner des Repositorys, gilt seine Stufe nicht für den Rest. Eine Datei mit Zugangsdaten bleibt
 * dagegen in jeder Liste stehen; nur ihren Inhalt gibt es nicht (`credentials`, agenten-zugriff/73).
 */
import { isOwner } from '../../shared/agent-api/caller'
import { CREDENTIAL_FILE } from '../../shared/credential-files'
import { gitCommonDirOf, locateGit, mainFolderOf } from '../../shared/git/git-location'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import { pathRulesFor } from '../platform'
import type { ClosedAt, DataFolder, NamesFrom, PathCaller } from '../ports/data-folder'
import type { GitFiles } from '../ports/git-files'
import {
  WHOLE_REPOSITORY,
  type CheckoutView,
  type CredentialRows,
  type NamedFile,
  type OpenRows,
  type RepositoryView
} from '../ports/repository-view'
import { closedPaths, credentialRows, namesOf } from './closed-paths'
import { createGitFolders } from './git-folders'

/** Die Pfade aus einer Liste, die zu sind. */
type ShutAmong = (paths: readonly string[]) => Promise<ReadonlySet<string>>

/** Die Dateien, von denen kein Name zu ist. */
async function openOf<T extends NamedFile>(files: readonly T[], shutAmong: ShutAmong): Promise<T[]> {
  const shut = await shutAmong(files.flatMap(namesOf))
  return files.filter((file) => !namesOf(file).some((name) => shut.has(name)))
}

/** Die Zeilen, deren Diff nichts Gesperrtes zeigen kann: Git nimmt einen Pfad auch als den Ordner, der er einmal war. */
async function patchableOf<T extends NamedFile>(files: readonly T[], shutAmong: ShutAmong): Promise<T[]> {
  const open = await openOf(files, shutAmong)
  const kept = new Set<NamedFile>(open)
  const above = new Set<string>()
  for (const name of files.filter((file) => !kept.has(file)).flatMap(namesOf))
    for (let at = name.indexOf('/'); at >= 0; at = name.indexOf('/', at + 1)) above.add(name.slice(0, at))
  return above.size ? open.filter((file) => !namesOf(file).some((name) => above.has(name))) : open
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
): Promise<{ top: string; places: string[]; gitFolders: (string | undefined)[] } | undefined> {
  const paths = pathRulesFor(platform)
  const found = await locateGit(environment, files, paths).catch(() => undefined)
  if (!found) return { top: environment, places: [environment], gitFolders: [] }
  const common = await gitCommonDirOf(found, files, paths)
  for (const folder of [found.gitDir, common]) if (folder !== undefined && (await shutFolder(folder))) return undefined
  const main = mainFolderOf(found, common, paths)
  if (main === undefined) return undefined
  return { top: found.folder, places: [...new Set([found.folder, main])], gitFolders: [found.gitDir, common] }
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
  /** Dieselbe Umgebung in einem anderen Checkout, wenn sie nur ein Unterordner des Repositorys ist. */
  const inTop = paths.relative(top, environment)
  const isPart = containsPath(top, environment, sources.platform) && inTop !== ''
  const measured = (folder: string): NamesFrom => ({
    folder,
    projects: isPart ? [folder, paths.join(folder, inTop)] : [folder]
  })
  /** Lesen misst ab dem Checkout; ist die Umgebung ein Teil davon, zählen die Pfade der Liste auch ab ihr. */
  function closedFrom(folder: string, closed: ClosedAt): ClosedAt {
    if (!isPart || !rule) return closed
    const { projects } = measured(folder)
    return async (path, options) =>
      (await closed(path, options)) ||
      (options?.content && (await rule.credentials(path, viewer, { ...options, projects })) ? CREDENTIAL_FILE : false)
  }
  const gitFolders = await createGitFolders(located.gitFolders, sources)
  /** Die Sicht auf einen Checkout: `folders` sind die Orte seiner Dateien, `barred` sagt ohne Nachsehen, was zu ist. */
  function seenAt(folders: readonly string[], barred: (path: string) => boolean) {
    async function shut(path: string): Promise<boolean> {
      if (barred(path)) return true
      for (const folder of folders) if (await rule?.closedInRepository(folder, path, viewer)) return true
      return false
    }
    async function shutAmong(paths: readonly string[]): Promise<ReadonlySet<string>> {
      const shutNow = new Set(paths.filter(barred))
      const left = paths.filter((path) => !shutNow.has(path))
      const closed = rule ? await closedPaths(left, folders, rule, viewer) : []
      return new Set([...shutNow, ...closed])
    }
    const from = folders.map(measured)
    const credentials: CredentialRows = async (files) => (rule ? credentialRows(files, from, rule, viewer) : [])
    return { shut, shutAmong, credentials }
  }
  const inGitFolder = await gitFolders.under(top)
  const main = seenAt(
    places,
    (path) => !containsPath(environment, paths.join(top, path), sources.platform) || inGitFolder(path)
  )
  const closed = closedFrom(top, await gitFolders.closedIn(environment))
  const { credentials } = main
  const isCredentialIn = (folder: string) => rule?.credentialNames(viewer, measured(folder)) ?? (() => false)
  async function at(folder: string | null): Promise<CheckoutView | undefined> {
    if (folder === null)
      return {
        shut: main.shut,
        open: (files) => patchableOf(files, main.shutAmong),
        credentials,
        isCredential: isCredentialIn(top),
        closed
      }
    if (await shutFolder(folder)) return undefined
    // Dieselbe Datei eines Worktrees zählt auch an ihrem Ort im Hauptordner. Der Hauptordner hat dazu seine Grenze.
    const tree = seenAt([folder, ...places], await gitFolders.under(folder))
    const open: OpenRows = (files) => patchableOf(files, tree.shutAmong)
    return {
      shut: tree.shut,
      open,
      credentials: tree.credentials,
      isCredential: isCredentialIn(folder),
      closed: closedFrom(folder, await gitFolders.closedIn(folder))
    }
  }
  const shutEntry = (entry: string): Promise<boolean> =>
    main.shut(paths.relative(top, paths.join(environment, entry)).split(paths.sep).join('/'))
  const open: OpenRows = (files) => openOf(files, main.shutAmong)
  const naming: RepositoryView['naming'] = async (folder) =>
    (await rule?.namedIn([environment, ...places, ...(folder === null ? [] : [folder])], viewer)) ?? (() => false)
  return { whole: false, shut: main.shut, shutEntry, shutFolder, naming, open, credentials, at, closed }
}
