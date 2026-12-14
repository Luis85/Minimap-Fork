/**
 * Die Aktionen der Git-Leiste ohne Terminal (ADR 0022): je Aktion der Befehl
 * des Ports `GitCli`. Verwerfen nicht verfolgter Dateien nur für Dateien, die
 * `git status --untracked-files=all` frisch einzeln nennt: `clean -f` löschte
 * mit einem Ordner als Pfad alles darin.
 */
import { commitReviewed } from './commit-review'
import { stashListOf } from '../../shared/git/stashes'
import { untrackedFiles } from '../../shared/git/action-outcome'
import type { GitAction, VisibleAction } from '../../shared/git/git-actions'
import type { GitCli, GitRun } from '../ports/git-cli'

/** Alle Aktionen außer Fetch, Pull und Push. */
type QuietAction = Exclude<GitAction, VisibleAction>

type QuietRun = GitRun | { reason: 'cancelled' | 'uncertain' }
type Current = () => boolean
type Validate = () => Promise<boolean>

const REFUSED: GitRun = { reason: 'refused' }

/** Startet die Aktion im Ordner `repo` (Wurzel des Checkouts) und gibt Git's Antwort. */
export function runQuiet(
  cli: GitCli,
  repo: string,
  action: QuietAction,
  current: Current = () => true,
  validate: Validate = async () => true
): Promise<QuietRun> {
  switch (action.kind) {
    case 'stage':
      return cli.stage(repo, action.paths)
    case 'unstage':
      return cli.unstage(repo, action.paths)
    case 'commit':
      return commitReviewed(cli, repo, action, current, validate)
    case 'amend':
      return Promise.resolve(REFUSED)
    case 'switch':
      return cli.switchBranch(repo, action.branch)
    case 'create-branch':
      return cli.createBranch(repo, action.branch)
    case 'track':
      return cli.trackBranch(repo, action.remote, action.branch)
    case 'delete-branch':
      return cli.deleteLocalBranch(repo, action.branch, action.force === true)
    case 'discard':
      return discard(cli, repo, action.tracked, action.untracked, current, validate)
    case 'stash-push':
    case 'stash-apply':
    case 'stash-pop':
    case 'stash-drop':
    case 'abort':
    case 'continue':
      return runStashOrOperation(cli, repo, action, current, validate)
  }
}

function runStashOrOperation(
  cli: GitCli,
  repo: string,
  action: Extract<QuietAction, { kind: `stash-${string}` | 'abort' | 'continue' }>,
  current: Current,
  validate: Validate
): Promise<QuietRun> {
  switch (action.kind) {
    case 'stash-push':
      return cli.stashPush(repo, action.message)
    case 'stash-apply':
      return applyStash(cli, repo, action.index, action.hash, current, validate)
    case 'stash-pop':
    case 'stash-drop':
      // Git entfernt nach Listenplatz. Auch nach einer Kontrolle könnte sich der Platz noch verschieben.
      return Promise.resolve(REFUSED)
    case 'abort':
      return cli.abortOperation(repo, action.operation)
    case 'continue':
      return cli.continueOperation(repo, action.operation)
  }
}

/** Die Liste erkennt veraltete Auswahlen. Nach der Prüfung zählt nur noch die unveränderliche Objekt-ID. */
async function applyStash(
  cli: GitCli,
  repo: string,
  index: number,
  hash: string | undefined,
  current: Current,
  validate: Validate
): Promise<QuietRun> {
  if (!hash) return REFUSED
  const list = stashListOf(await cli.stashList(repo))
  if (!list?.some((entry) => entry.index === index && entry.hash === hash)) return REFUSED
  if (!(await validate())) return REFUSED
  if (!current()) return { reason: 'cancelled' }
  return cli.stashApply(repo, hash)
}

/** Hat Git den Schritt ohne Fehler beendet? */
const succeeded = (run: GitRun): boolean => !('reason' in run) && run.exitCode === 0

/** Nennt `git status --untracked-files=all` jeden Pfad einzeln als nicht verfolgte Datei? Sonst Git's Antwort oder `refused`. */
async function checkUntracked(cli: GitCli, repo: string, untracked: readonly string[]): Promise<GitRun | undefined> {
  if (untracked.length === 0) return undefined
  const status = await cli.status(repo, 'removal')
  if ('reason' in status || status.exitCode !== 0) return status
  const files = untrackedFiles(status.stdout)
  return untracked.every((path) => files.has(path)) ? undefined : REFUSED
}

/** Erst die verfolgten Dateien (`restore`), dann die nicht verfolgten (`clean -f`); scheitert der erste Schritt, kein zweiter. */
async function discard(
  cli: GitCli,
  repo: string,
  tracked: readonly string[],
  untracked: readonly string[],
  current: Current,
  validate: Validate
): Promise<QuietRun> {
  if (tracked.length + untracked.length === 0) return REFUSED
  const refusal = await checkUntracked(cli, repo, untracked)
  if (refusal) return refusal
  if (!(await validate())) return REFUSED
  if (!current()) return { reason: 'cancelled' }
  const restored = tracked.length > 0 ? await cli.restoreFiles(repo, tracked) : undefined
  if (restored && (untracked.length === 0 || !succeeded(restored))) return restored
  if (restored && (!(await validate()) || !current())) return { reason: 'uncertain' }
  return cli.cleanFiles(repo, untracked)
}
