import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { uncommittedOf } from '../../../shared/git/worktree-details'
import { parseWorktreeList } from '../../../shared/git/worktree-output'
import { taskEffect } from '../../../shared/workflows/effects'
import { gitAction, workflowIsolation } from '../../../shared/workflows/git'
import { checkout } from '../../ports/workflow-profile'
import type { PrepareWorkspace } from '../executor'
import { localTip, pullTips } from './pull-tip'
import { commitWorkspace, releaseCommits } from './commit-workspace'
import { mergedWorkspace } from './merged-workspace'
import { pullSlot, pullWorkspace } from './pull-workspace'
import { output, read, safe, save, text, verified, type Sources } from './slots'

type Context = Parameters<PrepareWorkspace>[0]
const unavailable = { reason: 'unavailable' } as const
const changed = { reason: 'changed' } as const

function scope({ command, run }: Context) {
  const state = run.checkpoints.at(-1)?.state
  const pending = state?.pending.find((p) => p.invocationId === command.invocationId)
  const token = state?.tokens.find((t) => t.id === pending?.tokenId)
  if (!token) return undefined
  const key = token.forks.map((f) => [f.id, f.branch ?? token.id])
  if (command.itemId) key.push([token.id, command.itemId])
  return key
}

/** Der Ordner, für den der Lauf startete: ein Worktree der Umgebung oder sie selbst (checks/13). */
const homeOf = ({ environment, run }: Context) => run.worktree ?? environment

const IN_FOLDER: readonly string[] = ['prompt', 'file', 'ticket', 'git', 'script', 'command']

function needsFolder(input: Context) {
  const effect = taskEffect(input.run.definition, input.node)
  if ('reason' in effect) return false
  // Zu einem Pull Request gehört sein Stand, auch wenn der Schritt nur liest (workflows/74).
  if (input.run.pull) return IN_FOLDER.includes(effect.right)
  if (effect.right === 'git')
    return effect.level === 'full' || ['compare', 'resolve'].includes(gitAction(input.node)?.operation ?? '')
  if (effect.right === 'script' || effect.right === 'command') return effect.level === 'full'
  return ['prompt', 'file', 'ticket'].includes(effect.right) && effect.level !== 'read-only'
}

export function workspaces(parts: Sources) {
  const { data } = parts
  const tips = pullTips(parts)
  const slot = (input: Context) => parts.hash(JSON.stringify([input.environment, input.run.runId, scope(input)]))
  async function owned(input: Context, cwd: AbsolutePath) {
    const found = read(data)?.[slot(input)]
    return !!found && found.path === cwd && verified(parts, input.environment, found)
  }

  /**
   * Wovon ein eigener Worktree abzweigt. Bei einem Pull Request sein Stand: der im übernommenen Ordner des Laufs, davor
   * der frisch geholte, ohne den lokalen Branch zu bewegen. Nach dem Merge steht dort der Zielbranch.
   */
  async function baseOf(input: Context) {
    const {
      environment: root,
      run: { review, pull, runId }
    } = input
    if (review) return review.head
    if (!pull) return text(await parts.git.head(homeOf(input)))
    const taken = read(data)?.[pullSlot(parts, root, runId, pull)]
    if (taken) return localTip(parts.git, root, taken.branch)
    if (pull.commit) return pull.commit
    if (pull.mergedInto) {
      const target = await tips.remote(root, pull.mergedInto)
      return 'reason' in target ? target : target.head
    }
    const tip = await tips.compared(root, pull.branch)
    return 'reason' in tip ? tip : tip.behind ? tip.head : (tip.local ?? tip.head)
  }

  async function allocate(input: Context, key: string) {
    const root = input.environment
    const base = await baseOf(input)
    if (typeof base === 'object') return base
    if (!base || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(base)) return unavailable
    if (input.signal?.aborted || (input.stillAllowed && !(await input.stillAllowed()))) return changed
    if (!save(data, key, null)) return changed
    const made = await parts.create(root, base, key.slice(0, 10), input.signal)
    if (!made) return unavailable
    const real = await parts.real(made.path)
    const parsed = v.safeParse(checkout, { path: real, branch: made.branch })
    if (!parsed.success || !(await verified(parts, root, parsed.output))) return changed
    return save(data, key, parsed.output) ? { cwd: parsed.output.path } : changed
  }

  async function isolated(input: Context) {
    const { environment, node } = input
    const action = gitAction(node)
    if (!(await safe(parts.git, environment))) return unavailable
    const key = slot(input)
    const slots = read(data)
    if (!slots || slots[key] === null) return unavailable
    const entry = slots[key]
    if (entry) return (await verified(parts, environment, entry)) ? { cwd: entry.path } : changed
    if (action?.operation === 'cleanup') return changed
    if (action?.operation === 'compare' || action?.operation === 'resolve') return { cwd: homeOf(input) }
    return await allocate(input, key)
  }

  async function cleanRevision(environment: AbsolutePath, head: string) {
    const status = output(await parts.git.status(environment))
    if (status === undefined) return false
    const current = uncommittedOf(status)
    return current?.head === head && !current.files.length
  }

  /** Der Ordner eines Laufs an einem Pull Request; nach dem Merge ein neuer vom Zielbranch. */
  async function ofPull(input: Parameters<PrepareWorkspace>[0], pull: PullOrigin) {
    // Den Worktree des Pull Requests räumt kein Lauf weg: Er kann dem Menschen gehören.
    if (gitAction(input.node)?.operation === 'cleanup') return changed
    const prepare = pull.commit ? commitWorkspace : pull.mergedInto ? mergedWorkspace : pullWorkspace
    return prepare(parts, tips, { ...input, pull }).catch(() => ({ reason: 'worktree-missing' as const }))
  }

  /** Gibt es den Worktree des Laufs noch? Im Ordner der Umgebung liefe sonst etwas anderes, als jemand startete. */
  async function present({ environment, run }: Context) {
    if (!run.worktree) return true
    const listed = text(await parts.git.listWorktrees(environment))
    const rows = (listed && parseWorktreeList(listed)) || []
    const known = rows.slice(1).filter((row) => !row.prunable && !row.bare)
    const existing = (path: string) => parts.real(path).catch(() => undefined)
    const real = await existing(run.worktree)
    const paths = await Promise.all(known.map(({ path }) => existing(path)))
    return real !== undefined && paths.includes(real)
  }

  const prepareWorkspace: PrepareWorkspace = async (input) => {
    const { run, node } = input
    const home = homeOf(input)
    if (!(await present(input))) return { reason: 'worktree-missing' }
    if (!needsFolder(input)) return { cwd: home }
    const branch = scope(input)
    if (!branch) return changed
    const action = gitAction(node)
    if (!branch.length && run.pull) return ofPull(input, run.pull)
    if (!branch.length && workflowIsolation(run.definition, node) === 'workspace') {
      if (run.review && !(await cleanRevision(home, run.review.head))) return changed
      return action?.operation === 'cleanup' ? changed : { cwd: home }
    }
    try {
      return await isolated(input)
    } catch {
      return unavailable
    }
  }
  const releaseWorkspaces = (root: AbsolutePath, runs: () => readonly WorkflowRun[]) =>
    releaseCommits(parts, root, runs)
  return { owned, prepareWorkspace, releaseWorkspaces }
}
