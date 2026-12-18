/**
 * Der Ordner aus `X-Minimap-Folder` und die offene Umgebung dazu (mcp-server/04, 05, Spec Q18, Entscheidung
 * 2026-12-18 „Umgebung, Unterordner, Worktrees“). Es zählt der Ordner einer offenen Umgebung, jeder Ordner darin und
 * jeder Ordner in einem Git-Worktree desselben Repositorys wie eine offene Umgebung (derselbe gemeinsame Git-Ordner,
 * `gitCommonDirOf`); ein Agent in `.claude/worktrees/x` oder in einem Geschwister-Checkout gehört so zu seinem Projekt.
 * Zurück kommen die offene Umgebung und der Checkout, in dem der Ordner liegt: die Inbox verbindet mit dem Checkout
 * (der Koordinator ordnet einen Worktree wie über stdio über den bestätigten Stamm zu), der Server „extensions“ fragt
 * die Umgebung. Ein fremdes Repository unter der Umgebung ist kein eigener Checkout; es gilt die Umgebung.
 *
 * Verglichen wird nach dem Auflösen: `..` und Links löst `realpath` auf, Groß- und Kleinschreibung vergleicht
 * `samePath` nach den Regeln des Systems. Die Pfade offener Umgebungen sind beim Öffnen schon aufgelöst
 * (`open-environment.ts`). Ein relativer Pfad, ein zu langer oder einer, den es nicht gibt, zählt nicht. Git wird
 * nicht gestartet: Wo der Git-Ordner liegt, sagen die Dateien (`locateGit`, `commondir`).
 *
 * Davor prüft `folderHeaderRefusal` die Kopfzeile selbst: ohne sie `folder-missing`, mit einer Variable, die der Client
 * nicht erweitert hat (`${PWD}` wörtlich, etwa unter Windows in PowerShell ohne `PWD`), `folder-unexpanded`. So nennt
 * die Überwachung den Grund, statt nur „Ordner nicht offen“ (Spec Q18).
 */
import { realpath } from 'node:fs/promises'
import * as paths from 'node:path'
import { absolutePath, type AbsolutePath } from '../../../shared/brands'
import { gitCommonDirOf, locateGit, type GitFacts } from '../../../shared/git/git-location'
import { containsPath, samePath, type PathPlatform } from '../../../shared/path-containment'
import { nodeGitFiles } from '../node-files/git-files'

/** Längere Kopfzeilen weist der Endpunkt ab, ohne das Dateisystem zu fragen. */
const FOLDER_LIMIT = 4096

/** Eine Variable, die ein Client ohne Wert wörtlich stehen ließ: `${NAME}`, auch mit Vorgabe `${NAME:-…}`. */
const UNEXPANDED = /^\$\{[A-Z_][A-Z0-9_]*(:-[^}]*)?\}$/

/** Was der Ordner meint: die offene Umgebung und der Checkout (Umgebung oder Worktree), in dem er liegt. */
export interface OpenFolder {
  environment: AbsolutePath
  checkout: AbsolutePath
}

/** Was an der Kopfzeile selbst schon nicht stimmt; `undefined`, wenn sie einen Ordner nennt. */
export function folderHeaderRefusal(folder: string | undefined): 'folder-missing' | 'folder-unexpanded' | undefined {
  if (folder === undefined || folder === '') return 'folder-missing'
  return UNEXPANDED.test(folder) ? 'folder-unexpanded' : undefined
}

const realOf = (path: string): Promise<string | undefined> => realpath(path).catch(() => undefined)

/** Der Checkout, in dem `folder` liegt, mit seinem gemeinsamen Git-Ordner (aufgelöst); ohne Git nichts. */
async function repositoryOf(folder: string, git: GitFacts) {
  const found = await locateGit(folder, git, paths)
  const common = found && (await gitCommonDirOf(found, git, paths))
  const real = common && (await realOf(common))
  return found && real ? { checkout: found.folder, common: real } : undefined
}

/** Die innerste offene Umgebung, die `real` enthält. */
const innermost = (real: string, open: readonly AbsolutePath[], platform: PathPlatform) =>
  open
    .filter((environment) => containsPath(environment, real, platform))
    .sort((a, b) => b.length - a.length)[0]

/** Die offene Umgebung und der Checkout, die `folder` meint, oder `undefined`. */
export async function openFolderOf(
  folder: string,
  open: readonly AbsolutePath[],
  platform: PathPlatform,
  git: GitFacts = nodeGitFiles
): Promise<OpenFolder | undefined> {
  if (folder.length > FOLDER_LIMIT || !paths.isAbsolute(folder)) return undefined
  const real = await realOf(paths.resolve(folder))
  if (real === undefined) return undefined
  const own = await repositoryOf(real, git)
  const environment = innermost(real, open, platform)
  if (environment) {
    // Ein Worktree unter der Umgebung ist ihr Checkout nur, wenn er zu ihrem Repository gehört.
    const same = own && containsPath(environment, own.checkout, platform) && (await repositoryOf(environment, git))
    const checkout = same && samePath(same.common, own.common, platform) ? absolutePath(own.checkout) : environment
    return { environment, checkout }
  }
  if (!own) return undefined
  for (const candidate of open) {
    const theirs = await repositoryOf(candidate, git)
    if (theirs && samePath(theirs.common, own.common, platform))
      return { environment: candidate, checkout: absolutePath(own.checkout) }
  }
  return undefined
}
