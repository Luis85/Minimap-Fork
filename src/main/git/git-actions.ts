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
import { actionResources } from './action-resources'
import { pathRulesFor } from './path-rules'
import { gitMessageOf } from '../../shared/git/git-message'
import {
  isVisibleAction,
  type GitAction,
  type GitActionReason,
  type GitActionOutcome,
  type VisibleAction
} from '../../shared/git/git-actions'
import type { CheckoutLease } from '../ports/native-folders'
import type { PathPlatform } from '../../shared/path-containment'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import { commitLocation } from './commit-review'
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
  current?(): boolean
  authorize?: GitAuthorization
  output(data: string): void
  prompt(): void
}

export type GitAuthorization = (
  folder: AbsolutePath,
  root: string,
  action: GitAction,
  caller: ActionCaller
) => Promise<CheckoutLease | GitActionReason>

interface Request {
  page: number
  current(): boolean
  cancel(): void
  visible?: VisibleGitRun
  unsafe?: boolean
  settled?: Promise<void>
}

function requestFor(caller: ActionCaller): Request {
  let cancelled = false
  return {
    page: caller.page,
    current: () => !cancelled && caller.current?.() !== false,
    cancel() {
      if (cancelled) return
      cancelled = true
      if (this.visible?.cancel()) this.settled = new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }
}

const fail = (reason: GitActionReason, gitMessage?: string): GitActionOutcome =>
  gitMessage === undefined ? { ok: false, reason } : { ok: false, reason, gitMessage }

/** Zeitüberschreitung belegt nicht, dass die Änderung ausgeblieben ist. */
function portReason(reason: string): GitActionReason {
  if (reason === 'cancelled' || reason === 'uncertain' || reason === 'refused' || reason === 'missing') return reason
  return 'failed'
}

/** Die Aktionen, die vorher einen Upstream brauchen (I14: der erste Push geht mit `push-upstream`). */
const NEEDS_UPSTREAM: readonly GitAction['kind'][] = ['pull', 'push']

/** Alte Anfragen bereits vor der Ordnerwahl und jeder Rückfrage ablehnen. */
function unsupported(action: GitAction) {
  if (action.kind === 'discard') return action.untracked.length > 0
  if (action.kind === 'stash-apply') return !action.hash
  const blocked: readonly GitAction['kind'][] = [
    'force-push',
    'delete-remote-branch',
    'amend',
    'stash-pop',
    'stash-drop'
  ]
  return blocked.includes(action.kind)
}

/** Nur ein gleichnamiger, eindeutiger Upstream am selben Push-Ziel.
 * Für abweichende Publikationsregeln bleibt das Terminal. */
async function commandFor(cli: GitCli, repo: string, action: VisibleAction) {
  if (action.kind !== 'push') return visibleArgs(action)
  const result = await cli.pushTargets(repo)
  if ('reason' in result || result.exitCode !== 0 || result.stdout.includes('\ufffd')) return
  const heads = result.stdout.split(/\r?\n/).filter((line) => line.startsWith('*\0'))
  if (heads.length !== 1) return
  const [, local, remote, destination, push] = heads[0]!.split('\0')
  if (!local?.startsWith('refs/heads/') || local !== destination || !remote || remote !== push) return
  return visibleArgs(action, { remote, branch: local.slice('refs/heads/'.length) })
}

export function createGitActions(parts: GitActionParts) {
  const resources = actionResources(parts.files, parts.paths ?? pathRulesFor(parts.platform), parts.platform)
  const runs = new Map<string, Request>()
  let disposed = false
  const runKey = (page: number, requestId: number): string => `${page}:${requestId}`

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

  async function visible(
    repo: string,
    action: VisibleAction,
    caller: ActionCaller,
    request: Request,
    validate: () => Promise<boolean>
  ): Promise<GitActionOutcome> {
    const problem = await upstreamProblem(repo, action, request)
    if (problem) return problem
    if (!request.current()) return fail('cancelled')
    const args = await commandFor(parts.cli, repo, action)
    if (!request.current()) return fail('cancelled')
    if (!args) return fail('refused')
    const run = runVisibleGit(parts.visible, repo, args, {
      output: (text) => {
        if (request.current()) caller.output(text)
      },
      prompt: () => {
        if (request.current()) caller.prompt()
      },
      validate,
      current: request.current
    })
    request.visible = run
    const end = await run.done
    // Der PTY-Port garantiert das Ende aller erfassten Nachkommen spätestens
    // eine Sekunde nach kill. Der Exit der Wurzel kann davor eintreffen.
    await request.settled
    if ('reason' in end) {
      if (end.reason === 'lost') {
        request.unsafe = true
        return fail('uncertain')
      }
      if (end.reason === 'interrupted') return fail(action.kind === 'fetch' ? 'cancelled' : 'uncertain')
      return fail(end.reason)
    }
    if (end.exitCode === 0) return { ok: true }
    const reason = failureReason(action, end.exitCode, await checkoutAfter(repo), end.output)
    return fail(reason, gitMessageOf({ stderr: lastOutputLine(end.output) ?? '' }))
  }

  async function execute(
    folder: AbsolutePath,
    action: GitAction,
    caller: ActionCaller,
    request: Request
  ): Promise<GitActionOutcome> {
    const target = await resources.resolve(folder)
    if (!request.current()) return fail('cancelled')
    if (typeof target === 'string') return fail(target)
    if (action.kind === 'commit' && action.review?.location !== commitLocation(target)) return fail('refused')
    if (resources.occupied(target)) return fail('busy')
    const permission = await caller.authorize?.(folder, target.root, action, { ...caller, current: request.current })
    if (typeof permission === 'string') return fail(request.current() ? permission : 'cancelled')
    const release = resources.reserve(target)
    try {
      if (!release) return fail('busy')
      const validate = async () => {
        if (!(await resources.matches(folder, target, parts.cli))) return false
        return permission?.stillAllowed ? permission.stillAllowed() : true
      }
      if (!request.current()) return fail('cancelled')
      const valid = await validate()
      if (!request.current()) return fail('cancelled')
      if (!valid) return fail('refused')
      return await (isVisibleAction(action)
        ? visible(target.root, action, caller, request, validate)
        : quiet(target.root, action, request, validate))
    } finally {
      // Ohne bestätigtes Prozessende bleibt die Arbeitskopie bis zum App-Ende geschützt.
      if (!request.unsafe) {
        release?.()
        permission?.dispose()
      }
      if (release) parts.refresh(folder)
    }
  }

  async function run(folder: AbsolutePath, action: GitAction, caller: ActionCaller): Promise<GitActionOutcome> {
    if (disposed || caller.current?.() === false) return fail('cancelled')
    if (unsupported(action)) return fail('refused')
    const key = runKey(caller.page, caller.requestId)
    if (runs.has(key)) return fail('busy')
    const request = requestFor(caller)
    runs.set(key, request)
    try {
      return await execute(folder, action, caller, request)
    } catch {
      return fail('failed')
    } finally {
      runs.delete(key)
    }
  }

  function terminal(page: number, requestId: number) {
    const request = runs.get(runKey(page, requestId))
    return request?.current() ? request.visible : undefined
  }

  return {
    run,
    input: (page: number, requestId: number, data: string): void => terminal(page, requestId)?.input(data),
    resize: (page: number, requestId: number, cols: number, rows: number): void =>
      terminal(page, requestId)?.resize(cols, rows),
    cancel: (page: number, requestId: number): void => runs.get(runKey(page, requestId))?.cancel(),
    cancelPage(page: number): void {
      for (const entry of runs.values()) if (entry.page === page) entry.cancel()
    },
    dispose(): void {
      disposed = true
      for (const entry of runs.values()) entry.cancel()
    }
  }
}
