/**
 * Nachricht und Dateien eines Commits aus der Ansicht eines Worktrees
 * (worktree-management/34, Q55, ADR 0016), nur lesend. Gelesen wird nur, was
 * die zuletzt gezeigte Liste dieses Worktrees nennt (seit der Abzweigung,
 * höchstens `MAX_DETAIL_COMMITS`); jeden anderen Hash lehnt er ab, ohne `git`
 * zu starten. Ein Commit ändert sich nicht: je Umgebung und Hash einmal gelesen.
 */
import { commitBodyOf } from '../../shared/git/commit-details'
import {
  changedFilesOf,
  MAX_COMMIT_FILES,
  type BranchCommit,
  type WorktreeCommit,
  type WorktreeCommitReason
} from '../../shared/git/worktree-details'
import type { GitCli } from '../ports/git-cli'

/** So viele Commits bleiben im Speicher, über alle Umgebungen; der am längsten nicht gebrauchte geht zuerst. */
export const MAX_KEPT_COMMITS = 200

/** Von so vielen Worktrees merkt er sich die Liste. */
export const MAX_KEPT_LISTS = 100

type CommitAnswer = ({ ok: true } & WorktreeCommit) | { ok: false; reason: WorktreeCommitReason }

/** Setzt den Eintrag ans Ende und entfernt den ältesten, wenn es zu viele sind. */
function keep<T>(map: Map<string, T>, key: string, value: T, limit: number): void {
  map.delete(key)
  map.set(key, value)
  if (map.size > limit) map.delete(map.keys().next().value!)
}

/** Ein Pfad enthält kein Nullzeichen. */
const keyOf = (environmentPath: string, part: string): string => `${environmentPath}\0${part}`

export function createWorktreeCommits(cli: Pick<GitCli, 'branchCommitMessage' | 'branchCommitFiles'>) {
  /** Je Worktree die Hashes seiner zuletzt gelesenen Liste. */
  const lists = new Map<string, ReadonlySet<string>>()
  /** Was schon gelesen ist oder gerade gelesen wird. */
  const contents = new Map<string, Promise<WorktreeCommit | undefined>>()

  async function read(environmentPath: string, hash: string): Promise<WorktreeCommit | undefined> {
    const [message, diff] = await Promise.all([
      cli.branchCommitMessage(environmentPath, hash),
      cli.branchCommitFiles(environmentPath, hash)
    ])
    const body = commitBodyOf(message)
    const files = changedFilesOf(diff)
    if (body === undefined || !files) return undefined
    return { body, files: files.slice(0, MAX_COMMIT_FILES), fileCount: files.length }
  }

  return {
    /** Die Liste der Ansicht des Worktrees, frisch gelesen; `undefined`: Es gibt keine Ansicht (mehr). */
    setListed(environmentPath: string, worktree: string, commits: readonly BranchCommit[] | undefined): void {
      const key = keyOf(environmentPath, worktree)
      if (commits) keep(lists, key, new Set(commits.map(({ hash }) => hash)), MAX_KEPT_LISTS)
      else lists.delete(key)
    },

    /** Nachricht und Dateien des Commits `hash` aus der Liste des Worktrees, oder warum nicht. */
    async commitContent(environmentPath: string, worktree: string, hash: string): Promise<CommitAnswer> {
      if (!lists.get(keyOf(environmentPath, worktree))?.has(hash)) return { ok: false, reason: 'unlisted' }
      const key = keyOf(environmentPath, hash)
      const reading = contents.get(key) ?? read(environmentPath, hash)
      keep(contents, key, reading, MAX_KEPT_COMMITS)
      const content = await reading
      if (content) return { ok: true, ...content }
      // Was nicht lesbar war, bleibt nicht: Der nächste Versuch liest neu.
      if (contents.get(key) === reading) contents.delete(key)
      return { ok: false, reason: 'git' }
    }
  }
}

export type WorktreeCommits = ReturnType<typeof createWorktreeCommits>
