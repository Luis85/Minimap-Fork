/**
 * Commit-Nachricht aus dem vorgemerkten Diff von `claude -p` vorschlagen lassen
 * (git-integration/07, I10): liest `git diff --cached` im Hauptordner, reicht
 * den gekürzten Diff an den Harness weiter (agent-harness/14) und liefert einen
 * geschlossenen Grund statt einer Ausnahme. Höchstens ein Lauf je Ordner, je Umgebung unter einer Kennung vom Kern
 * (git/10); `cancel` beendet über `AbortSignal`.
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
import { createEnvironmentRuns } from './environment-runs'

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
  const running = createEnvironmentRuns<{ cancel(): void }>(parts.platform)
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

  async function suggest(folder: AbsolutePath, signal: AbortSignal): Promise<CommitSuggestOutcome> {
    const turn = parts.commitTurns(folder)
    if (!turn) return fail('claude-missing')
    if ('reason' in turn) return fail(turn.reason)
    const key = folderKey(folder, parts.platform)
    if (busy.has(key)) return fail('busy')
    busy.add(key)
    try {
      const root = await checkoutRoot(folder)
      if (root === 'no-repo' || root === 'worktree') return fail(root)
      return await runInRepo(turn, { repo: root, folder }, signal)
    } catch {
      return fail('failed')
    } finally {
      busy.delete(key)
    }
  }

  return {
    /** Schlägt eine Commit-Nachricht für die vorgemerkten Änderungen im Ordner vor. */
    start(environment: AbsolutePath): { id: string; done: Promise<CommitSuggestOutcome> } {
      const controller = new AbortController()
      const { id, ended } = running.add(environment, { cancel: () => controller.abort() })
      return { id, done: suggest(environment, controller.signal).finally(ended) }
    },
    cancel: (environment: AbsolutePath, id: string): void => running.of(environment, id)?.cancel(),
    /** Die Umgebung endet, und mit ihr jeder Vorschlag darin. */
    environmentClosed: (environment: AbsolutePath): void => running.cancelAll(environment),
    dispose: (): void => running.cancelAll()
  }
}

export type CommitSuggestions = ReturnType<typeof createCommitSuggest>
