/**
 * Commit-Nachricht aus dem vorgemerkten Diff von `claude -p` vorschlagen lassen
 * (git-integration/07, I10): liest `git diff --cached` im Hauptordner, reicht
 * den gekürzten Diff an den Harness weiter (agent-harness/14) und liefert einen
 * geschlossenen Grund statt einer Ausnahme. Höchstens ein Lauf je Ordner; `cancel` beendet über
 * `AbortSignal`.
 */
import type path from 'node:path'
import { parse } from 'valibot'
import { absolutePathSchema, type AbsolutePath } from '../../shared/brands'
import {
  buildCommitSuggestPrompt,
  type CommitSuggestOutcome,
  type CommitSuggestReason
} from '../../shared/git/commit-suggest'
import { withoutCredentials } from '../../shared/git/diff-parts'
import { locateGit } from '../../shared/git/git-location'
import type { PromptTextOf } from '../../shared/prompts/text-of'
import { pathRulesFor } from '../platform'
import { isWorktreeGitDir } from '../../shared/git/repo-path'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { CommitTurn, CommitTurns } from '../ports/commit-turn'
import type { GitBarCli } from '../ports/git-cli'
import { RECIPIENT } from '../ports/data-folder'
import type { GitFiles } from '../ports/git-files'

interface CommitSuggestParts {
  cli: Pick<GitBarCli, 'stagedDiff'>
  files: GitFiles
  commitTurns: CommitTurns
  /** Die Texte des Katalogs der Prompts in der Sprache der App (cli-aufrufe/22). */
  promptText: PromptTextOf
  platform: PathPlatform
  paths?: path.PlatformPath
}

const fail = (reason: CommitSuggestReason): CommitSuggestOutcome => ({ ok: false, reason })

export function createCommitSuggest(parts: CommitSuggestParts) {
  const busy = new Set<string>()
  const running = new Map<string, { page: number; controller: AbortController }>()
  const runKey = (page: number, requestId: number): string => `${page}:${requestId}`
  const paths = parts.paths ?? pathRulesFor(parts.platform)

  async function checkoutRoot(folder: AbsolutePath): Promise<string | 'no-repo' | 'worktree'> {
    const location = await locateGit(folder, parts.files, paths).catch(() => undefined)
    if (!location || !paths.isAbsolute(location.folder)) return 'no-repo'
    return location.gitDir && isWorktreeGitDir(location.gitDir) ? 'worktree' : location.folder
  }

  /** Der vorgemerkte Diff oder warum es keinen gibt. */
  async function stagedDiff(
    repo: string,
    folder: AbsolutePath,
    signal: AbortSignal
  ): Promise<string | CommitSuggestOutcome> {
    const diffRun = await parts.cli.stagedDiff(repo)
    if (signal.aborted) return fail('cancelled')
    if ('reason' in diffRun || diffRun.exitCode !== 0) return fail('failed')
    if (diffRun.stdout.trim() === '') return fail('nothing-staged')
    // Der Diff geht an ein Modell: Von einer Datei mit Zugangsdaten bleibt nur, dass sie sich änderte (agenten-zugriff/73).
    const isListed = parts.files.dataFolder?.credentialNames(RECIPIENT, { folder: repo, projects: [repo, folder] })
    return isListed ? withoutCredentials(diffRun.stdout, isListed) : diffRun.stdout
  }

  async function runInRepo(
    turn: CommitTurn,
    { repo, folder }: { repo: string; folder: AbsolutePath },
    signal: AbortSignal
  ): Promise<CommitSuggestOutcome> {
    const diff = await stagedDiff(repo, folder, signal)
    if (typeof diff !== 'string') return diff

    return turn(parse(absolutePathSchema, repo), buildCommitSuggestPrompt(diff, parts.promptText), signal)
  }

  /** Schlägt eine Commit-Nachricht für die vorgemerkten Änderungen im Ordner vor. */
  async function suggest(folder: AbsolutePath, page: number, requestId: number): Promise<CommitSuggestOutcome> {
    const turn = parts.commitTurns(folder)
    if (!turn) return fail('claude-missing')
    if ('reason' in turn) return fail(turn.reason)
    const key = folderKey(folder, parts.platform)
    if (busy.has(key)) return fail('busy')
    busy.add(key)
    const id = runKey(page, requestId)
    const controller = new AbortController()
    running.set(id, { page, controller })
    try {
      const root = await checkoutRoot(folder)
      if (root === 'no-repo' || root === 'worktree') return fail(root)
      return await runInRepo(turn, { repo: root, folder }, controller.signal)
    } catch {
      return fail('failed')
    } finally {
      running.delete(id)
      busy.delete(key)
    }
  }

  /** Bricht einen laufenden Vorschlag dieses Fensters über sein `AbortSignal` ab. */
  function cancel(page: number, requestId: number): void {
    running.get(runKey(page, requestId))?.controller.abort()
  }

  /** Bricht alle laufenden Vorschläge dieses Fensters ab (beim Schließen oder Neuladen). */
  function cancelPage(page: number): void {
    for (const entry of running.values()) if (entry.page === page) entry.controller.abort()
  }

  /** Bricht alle noch laufenden Vorschläge ab (Abbau der Route). */
  function dispose(): void {
    for (const entry of running.values()) entry.controller.abort()
  }

  return { suggest, cancel, cancelPage, dispose }
}
