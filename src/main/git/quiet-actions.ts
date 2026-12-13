/**
 * Die Aktionen der Git-Leiste ohne Terminal (ADR 0022): je Aktion der Befehl
 * des Ports `GitCli`. Verwerfen nicht verfolgter Dateien nur für Dateien, die
 * `git status --untracked-files=all` frisch einzeln nennt: `clean -f` löschte
 * mit einem Ordner als Pfad alles darin.
 */
import { untrackedFiles } from '../../shared/git/action-outcome'
import type { GitAction, VisibleAction } from '../../shared/git/git-actions'
import type { GitCli, GitRun } from '../ports/git-cli'

/** Alle Aktionen außer Fetch, Pull und Push. */
export type QuietAction = Exclude<GitAction, VisibleAction>

const REFUSED: GitRun = { reason: 'refused' }

/** Startet die Aktion im Ordner `repo` (Wurzel des Checkouts) und gibt Git's Antwort. */
export function runQuiet(cli: GitCli, repo: string, action: QuietAction): Promise<GitRun> {
  switch (action.kind) {
    case 'stage':
      return cli.stage(repo, action.paths)
    case 'unstage':
      return cli.unstage(repo, action.paths)
    case 'commit':
      return cli.commit(repo, action.message)
    case 'amend':
      return cli.amend(repo, action.message)
    case 'switch':
      return cli.switchBranch(repo, action.branch)
    case 'create-branch':
      return cli.createBranch(repo, action.branch)
    case 'track':
      return cli.trackBranch(repo, action.remote, action.branch)
    case 'delete-branch':
      return cli.deleteLocalBranch(repo, action.branch, action.force === true)
    case 'discard':
      return discard(cli, repo, action.tracked, action.untracked)
    default:
      return runStashOrOperation(cli, repo, action)
  }
}

function runStashOrOperation(
  cli: GitCli,
  repo: string,
  action: Extract<QuietAction, { kind: `stash-${string}` | 'abort' | 'continue' }>
): Promise<GitRun> {
  switch (action.kind) {
    case 'stash-push':
      return cli.stashPush(repo, action.message)
    case 'stash-apply':
      return cli.stashApply(repo, action.index)
    case 'stash-pop':
      return cli.stashPop(repo, action.index)
    case 'stash-drop':
      return cli.stashDrop(repo, action.index)
    case 'abort':
      return cli.abortOperation(repo, action.operation)
    case 'continue':
      return cli.continueOperation(repo, action.operation)
  }
}

/** Erst die verfolgten Dateien (`restore`), dann die nicht verfolgten (`clean -f`); scheitert der erste Schritt, kein zweiter. */
async function discard(
  cli: GitCli,
  repo: string,
  tracked: readonly string[],
  untracked: readonly string[]
): Promise<GitRun> {
  if (tracked.length + untracked.length === 0) return REFUSED
  if (untracked.length > 0) {
    const status = await cli.status(repo, 'removal')
    if ('reason' in status || status.exitCode !== 0) return status
    const files = untrackedFiles(status.stdout)
    if (!untracked.every((path) => files.has(path))) return REFUSED
  }
  if (tracked.length > 0) {
    const restored = await cli.restoreFiles(repo, tracked)
    if (untracked.length === 0 || 'reason' in restored || restored.exitCode !== 0) return restored
  }
  return cli.cleanFiles(repo, untracked)
}
