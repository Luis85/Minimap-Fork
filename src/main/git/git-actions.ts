import { sendTag } from './administration'
import { removeStash } from './panel-stash'
import { saveConflict } from './conflict-resolution'
import { runRebasePlan } from './rebase-plan'
import { configuredRemoteNames } from '../../shared/git/remotes'
import { runRevision } from './revision-edit'
import { deleteRemote } from './panel-delete'
import { discardFiles } from './panel-discard'
/**
 * Die schreibenden Git-Aktionen je Umgebung (ADR 0022, git-integration/04, git/10).
 * Jeder Lauf hat eine Kennung vom Kern; Abbruch, Ausgabe, Eingabe und Größe nennen
 * Umgebung und Kennung. Was ein Fenster dazu beiträgt, steht in `git-run.ts`.
 * Höchstens eine je Ordner zugleich: Eine zweite, während die erste läuft,
 * endet sofort mit `busy`, gleich wer sie startet.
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
import { panelCommit } from './panel-commit'
import { intended, publishCommit, publishThrough } from './panel-push'
import type { PanelRun } from './panel-run'
import { createEnvironmentRuns } from './environment-runs'
import { createRunOutput, type OutputSoFar } from './run-output'
import { isConfirmed, type GitAuthorization, type GitQuestion, type GitRunEnd, type GitRunOptions } from './git-run'
import { actionResources, type Resources } from './action-resources'
import { pathRulesFor } from '../platform'
import { gitMessageOf } from '../../shared/git/git-message'
import {
  isVisibleAction,
  needsSessionGuard,
  type GitAction,
  type GitActionReason,
  type GitActionOutcome,
  type VisibleAction
} from '../../shared/git/git-actions'
import type { Disposable } from '../ports/disposable'
import type { PathPlatform } from '../../shared/path-containment'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import { commitLocation } from './commit-review'
import { worktreesSettled } from './every-worktree'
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
  /**
   * Prüft die Belegung des Ordners für einen Aufrufer ohne Fenster. Ohne sie und ohne eigene des Aufrufers läuft keine
   * Aktion, die vorher nach Sessions fragt (I4).
   */
  authorize?: GitAuthorization
}

/** Ein gestarteter Lauf. */
interface StartedGitRun {
  id: string
  done: Promise<GitRunEnd>
}

interface Request {
  options: GitRunOptions
  output: ReturnType<typeof createRunOutput>
  current(): boolean
  cancel(): void
  /** Beendet den laufenden Prozess, ohne dass der Lauf als abgebrochen gilt. */
  stop(): void
  visible?: VisibleGitRun
  unsafe?: boolean
  settled?: Promise<void>
  /** Die unbeantwortete Rückfrage, an der dieser Lauf endet. */
  question?: GitQuestion
  made?: string
  /** Git fragte, und niemand kann antworten; `guessed`, wenn nur eine angefangene Zeile stehen blieb. */
  input?: 'asked' | 'guessed'
}

function requestFor(options: GitRunOptions): Request {
  let cancelled = false
  return {
    options,
    output: createRunOutput(),
    current: () => !cancelled && options.window?.current() !== false,
    cancel() {
      if (cancelled) return
      cancelled = true
      this.stop()
    },
    stop() {
      if (this.visible?.cancel()) this.settled = new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }
}

const fail = (reason: GitActionReason, gitMessage?: string): GitActionOutcome =>
  gitMessage === undefined ? { ok: false, reason } : { ok: false, reason, gitMessage }

/** Der Commit allein, wenn der Auftrag ihn auch gleich veröffentlichen wollte. */
function withoutPublishing(action: GitAction): GitAction | undefined {
  if (action.kind !== 'commit' || !action.publish) return undefined
  const { publish: _publish, ...commit } = action
  return commit
}

/** Das Ende eines Laufs: eine offene Rückfrage oder Eingabe wird ihr eigener Grund. */
function endOf(request: Request, action: GitAction, outcome: GitActionOutcome): GitRunEnd {
  if (outcome.ok) return outcome
  const { question, made, input } = request
  if (question) {
    const instead = made === undefined ? withoutPublishing(action) : undefined
    return {
      ...{ ok: false, reason: 'confirm', question, declined: outcome },
      ...(made !== undefined && { made }),
      ...(instead && { instead })
    }
  }
  // Nach einem ungewissen Ende bleibt es dabei: Dann belegt die Abfrage nicht, dass vorher nichts geschah.
  if (!input || request.unsafe || (input === 'guessed' && outcome.reason === 'uncertain')) return outcome
  return { ok: false, reason: 'input-needed', ...(outcome.commitKept && { commitKept: true }) }
}

/** Zeitüberschreitung belegt nicht, dass die Änderung ausgeblieben ist. */
function portReason(reason: string): GitActionReason {
  if (reason === 'cancelled' || reason === 'uncertain' || reason === 'refused' || reason === 'missing') return reason
  return 'failed'
}

/** Die Aktionen, die vorher einen Upstream brauchen (I14: der erste Push geht mit `push-upstream`). */
const NEEDS_UPSTREAM: readonly GitAction['kind'][] = ['pull', 'push']

/** Alte Anfragen bereits vor der Ordnerwahl und jeder Rückfrage ablehnen. */
function unsupported(action: GitAction) {
  if (action.kind === 'discard') return action.untracked.length > 0 && !action.proof
  if (action.kind === 'stash-pop' || action.kind === 'stash-drop') return !action.hash || !action.proof
  if (action.kind === 'delete-remote-branch') return !action.tip || !action.proof
  if (action.kind === 'stash-apply') return !action.hash
  return action.kind === 'force-push'
}

/** Keine URL und keine ausgedachte Gegenstelle aus der Oberfläche als Fetch-Quelle übernehmen. */
async function selectedRemoteExists(run: PanelRun, action: VisibleAction) {
  if (action.kind !== 'fetch' || !action.source) return true
  const listed = await run.cli.pushRemotes(run.target.root)
  return (
    !('reason' in listed) && listed.exitCode === 0 && configuredRemoteNames(listed.stdout).has(action.source.remote)
  )
}

export function createGitActions(parts: GitActionParts) {
  const paths = parts.paths ?? pathRulesFor(parts.platform)
  const resources = actionResources(parts.files, paths, parts.platform)
  const pendingReview = new Map<string, Set<string>>()
  const runs = createEnvironmentRuns<Request>(parts.platform)
  let disposed = false

  async function checkoutAfter(repo: string) {
    const run = await parts.cli.status(repo)
    return 'reason' in run || run.exitCode !== 0 ? undefined : parseCheckoutStatus(run.stdout)
  }

  async function quiet(
    repo: string,
    action: Exclude<GitAction, VisibleAction>,
    request: Request,
    validate: () => Promise<boolean>
  ): Promise<GitActionOutcome> {
    const current = () => !request.unsafe && request.current()
    const cli =
      parts.cli.guarded?.(current, validate, () => {
        request.unsafe = true
      }) ?? parts.cli
    const run = await runQuiet(cli, repo, action, request.current, validate)
    if ('reason' in run && run.reason === 'timeout') request.unsafe = true
    if (request.unsafe) return fail('uncertain')
    if ('reason' in run && run.reason === 'refused' && !request.current()) return fail('cancelled')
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

  async function upstreamProblem(repo: string, action: VisibleAction, request: Request) {
    if (!NEEDS_UPSTREAM.includes(action.kind)) return
    const before = await checkoutAfter(repo)
    if (!request.current()) return fail('cancelled')
    if (!before) return fail('failed')
    return before.ahead === null ? fail('no-upstream') : undefined
  }

  function panel(target: Resources, request: Request, validate: () => Promise<boolean>): PanelRun {
    const { options } = request
    const { window } = options
    const current = () => !request.unsafe && request.current()
    return {
      cli: parts.cli,
      files: parts.files,
      target,
      current,
      validate,
      pendingReview,
      uncertain: () => {
        request.unsafe = true
      },
      confirm(question) {
        if (isConfirmed(options, question)) return current()
        request.question ??= question
        return false
      },
      answers: options.answers ?? [],
      made: options.made,
      committed: (head) => {
        request.made = head
      },
      wantedInput: () => request.input !== undefined,
      async launch(args, verify, { indexFile, publishing, hooks } = {}) {
        if (!current()) return { reason: 'cancelled' }
        if (publishing !== undefined) window?.publishing?.(publishing)
        delete request.input
        const run = runVisibleGit(parts.visible, target.root, args, {
          output: (text) => {
            if (current()) request.output.push(text)
          },
          attended: window !== undefined,
          guesses: window !== undefined || !hooks,
          prompt: (known) => {
            if (!current()) return
            if (window) return window.prompt()
            request.input = known ? 'asked' : 'guessed'
            request.stop()
          },
          validate: async () => (await validate()) && current() && (await verify()) && current(),
          current,
          ...(indexFile && { indexFile })
        })
        request.visible = run
        const end = await run.done
        await request.settled
        delete request.visible
        if ('reason' in end && end.reason === 'lost') request.unsafe = true
        return end
      }
    }
  }

  async function push(run: PanelRun, action: Extract<VisibleAction, { kind: 'push' | 'push-upstream' }>) {
    const source = action.source
    if (!source || source.location !== commitLocation(run.target)) return fail('refused')
    if (action.kind === 'push-upstream' && action.branch !== source.branch) return fail('refused')
    const to = await intended(run, source, action.kind === 'push-upstream' ? action.remote : undefined)
    if (!to) return fail('refused')
    if (action.kind === 'push' && action.through) return publishThrough(run, to, source.head, action.through)
    return publishCommit(run, to, source.head)
  }

  async function visible(run: PanelRun, action: VisibleAction, request: Request): Promise<GitActionOutcome> {
    const repo = run.target.root
    const problem = await upstreamProblem(repo, action, request)
    if (problem) return problem
    if (!run.current()) return fail('cancelled')
    if (action.kind === 'push' || action.kind === 'push-upstream') return push(run, action)
    const args = visibleArgs(action)
    if (!args) return fail('refused')
    const end = await run.launch(args, () => selectedRemoteExists(run, action))
    if ('reason' in end) {
      if (end.reason === 'lost') return fail('uncertain')
      if (end.reason === 'interrupted') return fail(action.kind === 'fetch' ? 'cancelled' : 'uncertain')
      return fail(end.reason)
    }
    if (end.exitCode === 0) return { ok: true }
    const reason = failureReason(action, end.exitCode, await checkoutAfter(repo), end.output)
    return fail(reason, gitMessageOf({ stderr: lastOutputLine(end.output) ?? '' }))
  }

  function dispatch(action: GitAction, request: Request, run: PanelRun) {
    if (action.kind === 'amend' || (action.kind === 'commit' && action.manual)) return panelCommit(run, action)
    if (action.kind === 'stash-pop' || action.kind === 'stash-drop') return removeStash(run, action)
    if (action.kind === 'publish-tag') return sendTag(run, action)
    if (action.kind === 'delete-remote-branch') return deleteRemote(run, action)
    if (action.kind === 'discard' && action.untracked.length) return discardFiles(run, action)
    if (isVisibleAction(action)) return visible(run, action, request)
    return localAction(action, request, run)
  }
  async function localAction(action: Exclude<GitAction, VisibleAction>, request: Request, run: PanelRun) {
    if (action.kind === 'interactive-rebase')
      return runRebasePlan(run, action.edit, paths.join, (validate) =>
        quiet(run.target.root, action, request, validate)
      )
    if (action.kind === 'resolve-file') return saveConflict(run, action.resolution)
    if (action.kind === 'revision')
      return runRevision(run, action.edit, paths.join, (validate) => quiet(run.target.root, action, request, validate))
    // Einen verschwiegenen Worktree sähe auch Git selbst nicht (worktree-management/36).
    const settled = await worktreesSettled(run, action, paths, parts.platform)
    if (!request.current()) return fail('cancelled')
    if (!settled) return fail('unreadable-worktree')
    return quiet(run.target.root, action, request, run.validate)
  }

  /** Die Arbeitskopie dieses Laufs, oder warum er dort nicht beginnt. */
  async function targetOf(
    folder: AbsolutePath,
    action: GitAction,
    request: Request
  ): Promise<Resources | GitActionReason> {
    const target = await resources.resolve(folder)
    if (!request.current()) return 'cancelled'
    if (typeof target === 'string') return target
    const reviewed = action.kind === 'commit' || action.kind === 'amend'
    if (reviewed && action.review?.location !== commitLocation(target)) return 'refused'
    return resources.occupied(target) ? 'busy' : target
  }

  /** Prüft die Belegung; ohne Prüfung gibt es nichts freizugeben. */
  async function permit(folder: AbsolutePath, target: Resources, action: GitAction, { options, current }: Request) {
    const authorize = options.authorize ?? parts.authorize
    const { approval } = options
    const permission = await authorize?.(folder, target.root, action, { current, ...(approval && { approval }) })
    return typeof permission === 'string' && !current() ? 'cancelled' : permission
  }

  async function execute(folder: AbsolutePath, action: GitAction, request: Request): Promise<GitActionOutcome> {
    const target = await targetOf(folder, action, request)
    if (typeof target === 'string') return fail(target)
    const permission = await permit(folder, target, action, request)
    if (typeof permission === 'string') return fail(permission)
    const release = resources.reserve(target)
    try {
      if (!release) return fail('busy')
      const validate = () => resources.matches(folder, target, parts.cli, permission?.checkWriters)
      const valid = request.current() && (await validate())
      if (!request.current()) return fail('cancelled')
      if (!valid) return fail('refused')
      return await dispatch(action, request, panel(target, request, validate))
    } finally {
      // Ohne bestätigtes Prozessende bleibt die Arbeitskopie bis zum App-Ende geschützt.
      if (!request.unsafe) {
        release?.()
        permission?.dispose()
      }
      // Eine offene Rückfrage hat noch nichts geändert.
      if (release && (!request.question || request.made)) parts.refresh(folder)
    }
  }

  async function end(folder: AbsolutePath, action: GitAction, request: Request): Promise<GitRunEnd> {
    if (disposed || !request.current()) return fail('cancelled')
    const { options } = request
    if (unsupported(action)) return fail('refused')
    if (needsSessionGuard(action.kind) && !options.authorize && !parts.authorize) return fail('refused')
    try {
      return endOf(request, action, await execute(folder, action, request))
    } catch {
      return fail('failed')
    }
  }

  const terminal = (environment: AbsolutePath, id: string) => {
    const request = runs.of(environment, id)
    return request?.current() ? request.visible : undefined
  }

  return {
    /** Startet eine Aktion im Hauptordner der Umgebung; Rückfragen enden als Grund (`git-run.ts`). */
    start(environment: AbsolutePath, action: GitAction, options: GitRunOptions = {}): StartedGitRun {
      const request = requestFor(options)
      const { id, ended } = runs.add(environment, request)
      return { id, done: end(environment, action, request).finally(ended) }
    },
    /** Die Ausgabe eines laufenden sichtbaren Laufs: was schon da ist und jede weitere. */
    follow(
      environment: AbsolutePath,
      id: string,
      listener: (data: string) => void
    ): (Disposable & { output: OutputSoFar }) | undefined {
      return runs.of(environment, id)?.output.follow(listener)
    },
    input: (environment: AbsolutePath, id: string, data: string): void => terminal(environment, id)?.input(data),
    resize: (environment: AbsolutePath, id: string, cols: number, rows: number): void =>
      terminal(environment, id)?.resize(cols, rows),
    cancel: (environment: AbsolutePath, id: string): void => runs.of(environment, id)?.cancel(),
    /** Die Umgebung endet: Kein Lauf und kein Prozess darin bleibt. */
    environmentClosed: (environment: AbsolutePath): void => runs.cancelAll(environment),
    dispose(): void {
      disposed = true
      runs.cancelAll()
    }
  }
}

export type GitActions = ReturnType<typeof createGitActions>
