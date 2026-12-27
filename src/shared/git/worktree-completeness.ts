/**
 * Nennt `git worktree list` jeden Worktree (worktree-management/36)? Git führt je Worktree einen Ordner unter
 * `<Git-Ordner>/worktrees/` und überspringt ihn still, wenn sich darin `gitdir` nicht lesen lässt; der Befehl meldet
 * trotzdem Erfolg. Lässt sich darin `HEAD` nicht lesen, nennt er den Ordner, aber nicht den Branch. Wer aus dem Fehlen in der Liste etwas ändert oder löscht, fragt vorher hier. Anzeigen brauchen das
 * nicht. Ohne `git`, aus Dateien; der Zugriff kommt herein wie bei `git-location.ts`.
 */
import { sameFolder, type PathPlatform } from '../path-containment'
import type { GitFacts } from './git-location'
import type { WorktreeEntry } from './worktree-output'

/**
 * Was unter einem Pfad liegt. `missing`: Dort ist sicher nichts. `unknown`: Es ließ sich nicht feststellen, etwa ohne Recht
 * oder hinter einem Verweis ins Leere; wer davon abhängig etwas freigibt, sperrt dann.
 */
export type SureKind = 'directory' | 'file' | 'other' | 'missing' | 'unknown'

/** Rohe Fakten über den Git-Ordner. */
export interface AdminFacts extends Pick<GitFacts, 'readText'> {
  sureKind(path: string): Promise<SureKind>
  /** Die Namen in einem Ordner; nichts, wenn es ihn nicht gibt oder er sich nicht lesen lässt. */
  namesIn(folder: string): Promise<readonly string[] | undefined>
  /** Der Pfad ohne Verknüpfungen; nichts, wenn es ihn nicht gibt. */
  realPath(path: string): Promise<string | undefined>
}

interface Paths {
  join(...parts: string[]): string
  resolve(...parts: string[]): string
}

/**
 * Der gemeinsame Git-Ordner zum ersten Eintrag der Liste, auch wenn die Umgebung selbst ein Worktree ist: Git nennt dort
 * diesen Ordner ohne ein `/.git` am Ende, bei einem nackten oder getrennten Git-Ordner also ihn selbst.
 */
async function commonDirOf(main: string, files: AdminFacts, paths: Paths): Promise<string | undefined> {
  const inside = paths.join(main, '.git')
  const kind = await files.sureKind(inside)
  if (kind === 'directory') return inside
  return kind === 'missing' && (await files.sureKind(paths.join(main, 'HEAD'))) === 'file' ? main : undefined
}

/** Was die Prüfung von einer Zeile der Liste braucht; ohne `head` und `branch` geht es nur um den Ordner. */
type ListedRow = Pick<WorktreeEntry, 'path'> & Partial<Pick<WorktreeEntry, 'head' | 'branch' | 'bare'>>

/**
 * Verschweigt Git zu dieser Zeile, was ausgecheckt ist? Ist `HEAD` nicht lesbar, steht dort ein Commit aus Nullen und kein
 * Branch, und `git branch -d` löschte ihn. Ein Branch ohne Commit hat auch Nullen, aber seinen Namen.
 */
const hidesBranch = ({ head, branch, bare }: ListedRow): boolean => !branch && !bare && !!head && /^0+$/.test(head)

/** Der Worktree, auf den ein Ordner unter `worktrees/` zeigt; `gone`: sicher kein `gitdir` darin. */
async function targetOf(
  admin: string,
  files: AdminFacts,
  paths: Paths
): Promise<{ folder: string } | 'gone' | 'unknown'> {
  const gitdir = paths.join(admin, 'gitdir')
  const text = (await files.readText(gitdir))?.trimEnd()
  if (!text) return (await files.sureKind(gitdir)) === 'missing' ? 'gone' : 'unknown'
  return { folder: paths.resolve(admin, text.replace(/\/\.git$/, '')) }
}

/**
 * Steht jeder Worktree in `entries`, der ganzen Ausgabe von `git worktree list` mit dem Hauptordner zuerst? Nein auch,
 * wenn es sich nicht feststellen lässt, wenn Git zu einem nicht sagt, was darin ausgecheckt ist, und wenn eben einer dazukam;
 * den nennt die nächste Liste. Ein Ordner unter
 * `worktrees/`, der sicher kein `gitdir` hat, ist kein Worktree mehr.
 */
export async function everyWorktreeListed(
  entries: readonly ListedRow[],
  files: AdminFacts,
  paths: Paths,
  platform: PathPlatform
): Promise<boolean> {
  const [main, ...linked] = entries
  const common = main && (await commonDirOf(main.path, files, paths))
  if (!common || entries.some(hidesBranch)) return false
  const folder = paths.join(common, 'worktrees')
  const names = await files.namesIn(folder)
  if (!names) return (await files.sureKind(folder)) === 'missing'
  const targets = await Promise.all(names.map((name) => targetOf(paths.join(folder, name), files, paths)))
  if (targets.includes('unknown')) return false
  const left = linked.map(({ path }) => paths.resolve(path))
  const real = async (path: string) => (await files.realPath(path)) ?? path
  /** Jede Zeile der Liste steht für einen Ordner: Zeigen zwei auf denselben Worktree, braucht es zwei Zeilen. */
  const take = (path: string, rows: readonly string[]) => {
    const at = rows.findIndex((row) => sameFolder(row, path, platform))
    return at >= 0 && left.splice(at, 1).length > 0
  }
  for (const target of targets) {
    if (typeof target === 'string' || take(target.folder, left)) continue
    // Einen relativen Verweis löst Git samt Verknüpfungen auf.
    if (!take(await real(target.folder), await Promise.all(left.map(real)))) return false
  }
  return true
}
