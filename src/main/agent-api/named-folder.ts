/**
 * Gehört ein Ordner, den der Mensch mit `--folder` nannte, zum Projekt des Aufrufers (agenten-zugriff/16, REL-143)? Es
 * zählen die Umgebung des Tokens samt Unterordnern und Worktrees, auch denen neben ihr, dazu der Arbeitsordner eines
 * Laufs. Verglichen wird wie beim Halt (`./token-hold.ts`) in kanonischer Form.
 *
 * Die Worktrees, die ein Fenster beobachtet (`rootsOf`), reichen nicht: Ohne Fenster kennt die App keine. Trifft keiner
 * davon, nennt darum Git sie frisch (`linkedFolders`), mit und ohne Fenster gleich.
 */
import type { HeldCaller } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { canonicalOf, insideOf, type FolderForm } from './token-hold'

/** Was der Vergleich neben der Form der Ordner braucht. */
export interface NamedFolderForm extends FolderForm {
  /** Die Worktrees einer Umgebung frisch aus Git; ohne zählen nur die aus `rootsOf`. */
  linkedFolders?(environment: AbsolutePath): Promise<readonly string[]>
}

export async function belongsToCaller(folder: string, caller: HeldCaller, folders: NamedFolderForm): Promise<boolean> {
  const { environment } = caller
  const inside = async (roots: readonly string[]) =>
    insideOf(await Promise.all(roots.map((root) => canonicalOf(folders, root))), folder, folders)
  const workdir = caller.kind === 'minimap-agent' && caller.run ? [caller.run.workdir] : []
  if (await inside([environment, ...workdir, ...(folders.rootsOf?.(environment) ?? [])])) return true
  return inside((await folders.linkedFolders?.(environment)) ?? [])
}
