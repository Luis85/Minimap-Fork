/**
 * Gehört ein Ordner, den der Mensch mit `--folder` nannte, zum Projekt des Aufrufers (agenten-zugriff/16, REL-143)? Es
 * zählen die Umgebung des Tokens samt Unterordnern und Worktrees, auch denen neben ihr, dazu der Arbeitsordner eines
 * Laufs. Verglichen wird wie beim Halt (`./token-hold.ts`) in kanonischer Form.
 *
 * Ein eigenes Projekt in einem dieser Ordner gehört nicht dazu: Der Aufruf träfe sonst still das Projekt außen herum.
 * Ein Worktree ist keines, sondern eine weitere Arbeitskopie desselben Projekts (ADR 0027).
 *
 * Die Worktrees, die ein Fenster beobachtet (`rootsOf`), reichen nicht: Ohne Fenster kennt die App keine. Trifft keiner
 * davon, nennt darum Git sie frisch (`linkedFolders`), mit und ohne Fenster gleich.
 */
import { join, posix, win32 } from 'node:path'
import type { HeldCaller } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { ENVIRONMENT_FILE } from '../../shared/environment-file/model'
import { containsPath, sameFolder } from '../../shared/path-containment'
import { DEFAULT_TICKET_ROOT } from '../../shared/setup/model'
import { canonicalOf, type FolderForm } from './token-hold'

/** Was der Vergleich neben der Form der Ordner braucht. */
export interface NamedFolderForm extends FolderForm {
  /** Die Worktrees einer Umgebung frisch aus Git; ohne zählen nur die aus `rootsOf`. */
  linkedFolders?(environment: AbsolutePath): Promise<readonly string[]>
  /** Ist der Ordner ein eigenes Projekt (`projectCheck`)? Ohne gilt jeder Unterordner als Teil des Projekts. */
  isProject?(folder: string): Promise<boolean>
}

/** Woran ein Ordner als eigenes Projekt zu erkennen ist: sein Repository, seine Tickets, Minimaps Dateien darin. */
const PROJECT_ENTRIES = ['.git', DEFAULT_TICKET_ROOT, '.minimap', ENVIRONMENT_FILE]

/** Ein eigenes Projekt: Es hat ein Client-Token (`environments`) oder einen der Einträge, die nur im Projektordner liegen. */
export function projectCheck(
  folders: FolderForm,
  environments: () => readonly string[]
): NonNullable<NamedFolderForm['isProject']> {
  return async (folder) => {
    if (environments().some((environment) => sameFolder(environment, folder, folders.platform))) return true
    const found = await Promise.all(PROJECT_ENTRIES.map((entry) => canonicalOf(folders, join(folder, entry))))
    return found.some((entry) => entry !== undefined)
  }
}

/** Liegt der Ordner in einem dieser Ordner, ohne ein eigenes Projekt dazwischen? Er ist schon kanonisch. */
async function partOf(roots: readonly string[], asked: string, folders: NamedFolderForm): Promise<boolean> {
  const { platform } = folders
  const forms = await Promise.all(roots.map((root) => canonicalOf(folders, root)))
  const around = forms.flatMap((root) => (root !== undefined && containsPath(root, asked, platform) ? [root] : []))
  if (around.length === 0) return false
  const nearest = around.reduce((one, other) => (containsPath(one, other, platform) ? other : one))
  const { dirname } = platform === 'win32' ? win32 : posix
  for (let at = asked; !containsPath(at, nearest, platform); at = dirname(at))
    if (await folders.isProject?.(at)) return false
  return true
}

export async function belongsToCaller(folder: string, caller: HeldCaller, folders: NamedFolderForm): Promise<boolean> {
  const { environment } = caller
  const asked = await canonicalOf(folders, folder)
  if (asked === undefined) return false
  const workdir = caller.kind === 'minimap-agent' && caller.run ? [caller.run.workdir] : []
  const known = [environment, ...workdir, ...(folders.rootsOf?.(environment) ?? [])]
  if (await partOf(known, asked, folders)) return true
  return partOf((await folders.linkedFolders?.(environment)) ?? [], asked, folders)
}
