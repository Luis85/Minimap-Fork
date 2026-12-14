/**
 * Die schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04).
 * Höchstens eine je Ordner zugleich: Eine zweite, während die erste läuft,
 * endet sofort mit `busy` (auch aus einem zweiten Fenster derselben Umgebung).
 * Nur im Hauptordner (I12): Ohne Repo `missing`, in einem Worktree `worktree`.
 * Die Befehle laufen in der Wurzel des Checkouts, weil `git status` die Pfade
 * von dort aus nennt. Danach liest `refresh` den Zustand gleich neu, wie die
 * Aktion auch ausging. Jede Aktion endet mit einem `GitActionOutcome`, nie mit
 * einer Ausnahme.
 */
import type path from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { failureReason, lastOutputLine } from '../../shared/git/action-outcome'
import { visibleArgs } from '../../shared/git/action-args'
import { parseCheckoutStatus } from '../../shared/git/checkout-status'
import { locateGit } from '../../shared/git/git-location'
import { pathRulesFor } from './path-rules'
import { gitMessageOf } from '../../shared/git/git-message'
import {
  isVisibleAction,
  type GitAction,
  type GitActionReason,
  type GitActionOutcome,
  type VisibleAction
} from '../../shared/git/git-actions'
import { isWorktreeGitDir } from '../../shared/git/repo-path'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { GitCli, GitRun } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import { runQuiet } from './quiet-actions'
import { runVisibleGit, type VisibleGitParts, type VisibleGitRun } from './visible-git'

interface GitActionParts {
  cli: GitCli
  files: GitFiles
  visible: VisibleGitParts
  /** Nach jeder Aktion: den Zustand des Checkouts in den Fenstern des Ordners gleich neu lesen. */
  refresh(folder: AbsolutePath): void
  platform: PathPlatform
  paths?: path.PlatformPath
}

/** Ein Lauf aus einem Fenster: dessen `id`, die `requestId` der Anfrage und wohin die Ausgabe des Terminals geht. */
export interface ActionCaller {
  page: number
  requestId: number
  output(data: string): void
  prompt(): void
}

const fail = (reason: GitActionReason, gitMessage?: string): GitActionOutcome =>
  gitMessage === undefined ? { ok: false, reason } : { ok: false, reason, gitMessage }

/** Ein Grund des Ports als Grund der Aktion: `timeout` zählt als `failed`. */
const portReason = (reason: string): GitActionReason =>
  reason === 'refused' || reason === 'missing' ? reason : 'failed'

/** Die Aktionen, die vorher einen Upstream brauchen (I14: der erste Push geht mit `push-upstream`). */
const NEEDS_UPSTREAM: readonly GitAction['kind'][] = ['pull', 'push', 'force-push']

export function createGitActions(parts: GitActionParts) {
  const busy = new Set<string>()
  /** Die sichtbaren Läufe nach Fenster und `requestId`, für Eingabe, Größe und „Abbrechen“. */
  const runs = new Map<string, { page: number; run: VisibleGitRun }>()
  const runKey = (page: number, requestId: number): string => `${page}:${requestId}`
  const paths = parts.paths ?? pathRulesFor(parts.platform)

  /** Die Wurzel des Checkouts, oder warum keine Aktion dort läuft. */
  async function checkoutRoot(folder: AbsolutePath): Promise<string | GitActionReason> {
    const location = await locateGit(folder, parts.files, paths).catch(() => undefined)
    if (!location) return 'missing'
    return location.gitDir && isWorktreeGitDir(location.gitDir) ? 'worktree' : location.folder
  }

  async function checkoutAfter(repo: string) {
    const run = await parts.cli.status(repo)
    return 'reason' in run || run.exitCode !== 0 ? undefined : parseCheckoutStatus(run.stdout)
  }

  async function quiet(repo: string, action: Exclude<GitAction, VisibleAction>): Promise<GitActionOutcome> {
    const run: GitRun = await runQuiet(parts.cli, repo, action)
    if ('reason' in run) return fail(portReason(run.reason))
    if (run.exitCode === 0) return { ok: true }
    const reason = failureReason(action, run.exitCode, await checkoutAfter(repo))
    if (reason === 'failed' && action.kind === 'delete-branch' && !action.force) {
      // `branch -d` endet bei jedem Grund mit 1; nicht zusammengeführt ist er, wenn HEAD ihn nicht enthält.
      const merged = await parts.cli.isMerged(repo, action.branch, 'HEAD')
      if (!('reason' in merged) && merged.exitCode === 1) return fail('not-merged', gitMessageOf(run))
    }
    return fail(reason, gitMessageOf(run))
  }

  async function visible(repo: string, action: VisibleAction, caller: ActionCaller): Promise<GitActionOutcome> {
    const args = visibleArgs(action)
    if (!args) return fail('refused')
    if (NEEDS_UPSTREAM.includes(action.kind)) {
      const before = await checkoutAfter(repo)
      if (before && before.ahead === null) return fail('no-upstream')
    }
    const key = runKey(caller.page, caller.requestId)
    const run = runVisibleGit(parts.visible, repo, args, caller)
    runs.set(key, { page: caller.page, run })
    const end = await run.done.finally(() => runs.delete(key))
    if ('reason' in end) return fail(end.reason)
    if (end.exitCode === 0) return { ok: true }
    const reason = failureReason(action, end.exitCode, await checkoutAfter(repo), end.output)
    return fail(reason, gitMessageOf({ stderr: lastOutputLine(end.output) ?? '' }))
  }

  /** Führt die Aktion im Ordner `folder` aus, höchstens eine je Ordner zugleich. */
  async function run(folder: AbsolutePath, action: GitAction, caller: ActionCaller): Promise<GitActionOutcome> {
    const key = folderKey(folder, parts.platform)
    if (busy.has(key)) return fail('busy')
    busy.add(key)
    try {
      const root = await checkoutRoot(folder)
      if (root === 'missing' || root === 'worktree') return fail(root)
      return await (isVisibleAction(action) ? visible(root, action, caller) : quiet(root, action))
    } catch {
      // Ein Port wirft nicht; was doch fliegt, ist ein Scheitern, kein Absturz der Anfrage.
      return fail('failed')
    } finally {
      busy.delete(key)
      parts.refresh(folder)
    }
  }

  return {
    run,
    input: (page: number, requestId: number, data: string): void => runs.get(runKey(page, requestId))?.run.input(data),
    resize: (page: number, requestId: number, cols: number, rows: number): void =>
      runs.get(runKey(page, requestId))?.run.resize(cols, rows),
    /** „Abbrechen“ am sichtbaren Lauf dieses Fensters; ohne Lauf ohne Wirkung. */
    cancel: (page: number, requestId: number): void => runs.get(runKey(page, requestId))?.run.cancel(),
    /** Bricht alle sichtbaren Läufe dieses Fensters ab (beim Schließen oder Neuladen). */
    cancelPage(page: number): void {
      for (const entry of runs.values()) if (entry.page === page) entry.run.cancel()
    },
    /** Bricht alle noch laufenden sichtbaren Aktionen ab (Abbau der Route). */
    dispose(): void {
      for (const entry of runs.values()) entry.run.cancel()
    }
  }
}
