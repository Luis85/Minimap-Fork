/**
 * Ersatz für den Port `WorktreeFiles` (worktree-management/04, 08, 11): die
 * Ordner, die es gibt, echte Pfade hinter Verknüpfungen (`links`) und eine
 * Kopie, die mitschreibt, statt etwas zu kopieren.
 */
import type { FileCopy, FileStart, WorktreeFiles } from '../../src/main/ports/git-files'

interface FakeWorktreeFiles extends WorktreeFiles {
  /** Verknüpfungen: Pfad → echter Pfad; sie gelten als Ordner. */
  links: Record<string, string>
  /** Jede Kopie mit Quelle, Ziel und Worktree. */
  copies: { from: string; to: string; root: string }[]
  /** Was `readStartInside` je `root/datei` liest; alles andere fehlt. */
  starts: Record<string, FileStart>
  /** Namen unter `.git/worktrees`, deren `gitdir` sich nicht lesen lässt: Git verschweigt sie (worktree-management/36). */
  hidden: string[]
  /** Jede gelesene Datei, `root/datei`. */
  reads: string[]
}

/**
 * `folders`: die Ordner, die es gibt; `'all'`: jeder Pfad ist ein Ordner und
 * sein eigener echter Pfad. `copy`: was jede Kopie meldet (ab Werk `copied`).
 */
export function fakeWorktreeFiles(
  folders: readonly string[] | 'all',
  { copy = 'copied' }: { copy?: FileCopy } = {}
): FakeWorktreeFiles {
  const links: Record<string, string> = {}
  const copies: FakeWorktreeFiles['copies'] = []
  const starts: FakeWorktreeFiles['starts'] = {}
  const reads: string[] = []
  const hidden: string[] = []
  const exists = (entry: string) => folders === 'all' || folders.includes(entry)
  return {
    links,
    copies,
    starts,
    reads,
    hidden,
    namesIn: async () => (hidden.length > 0 ? hidden : undefined),
    readText: async () => undefined,
    sureKind: async (entry) =>
      entry.endsWith('gitdir') ? 'unknown' : /[\\/]worktrees$/.test(entry) ? 'missing' : 'directory',
    async readStartInside(root, relative) {
      reads.push(`${root}/${relative}`)
      return starts[`${root}/${relative}`]
    },
    kind: async (entry) => (exists(entry) || entry in links ? 'directory' : undefined),
    directoryId: async (entry) => (exists(entry) ? entry : undefined),
    realPath: async (entry) => links[entry] ?? (exists(entry) ? entry : undefined),
    async copyFile(from, to, root) {
      copies.push({ from, to, root })
      return copy
    }
  }
}

/** Was `gitWorkflow` neben den Befehlen braucht: Dateien, nach denen Git jeden Worktree nennt. */
export const listedWorktrees = () => ({ files: fakeWorktreeFiles('all'), platform: 'posix' as const })
