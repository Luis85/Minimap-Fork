import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { parseWorktreeList } from '../../../shared/git/worktree-output'
import { uncommittedOf } from '../../../shared/git/worktree-details'
import { taskEffect } from '../../../shared/workflows/effects'
import { gitAction, workflowIsolation } from '../../../shared/workflows/git'
import { checkout, type Checkout } from '../../ports/workflow-profile'
import type { PrepareWorkspace } from '../executor'
import { pullWorkspace, tipOf } from './pull-workspace'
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
  const slot = (input: Context) => parts.hash(JSON.stringify([input.environment, input.run.runId, scope(input)]))
  async function owned(input: Context, cwd: AbsolutePath) {
    const found = read(data)?.[slot(input)]
    return !!found && found.path === cwd && verified(parts, input.environment, found)
  }

  async function allocate(input: Context, key: string) {
    const root = input.environment
    const { review, pull } = input.run
    const base = review?.head ?? (pull ? await tipOf(parts.git, root, pull.branch) : text(await parts.git.head(root)))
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
    if (action?.operation === 'compare' || action?.operation === 'resolve') return { cwd: environment }
    return await allocate(input, key)
  }

  async function cleanRevision(environment: AbsolutePath, head: string) {
    const status = output(await parts.git.status(environment))
    if (status === undefined) return false
    const current = uncommittedOf(status)
    return current?.head === head && !current.files.length
  }

  const prepareWorkspace: PrepareWorkspace = async (input) => {
    const { environment, run, node } = input
    if (!needsFolder(input)) return { cwd: environment }
    const branch = scope(input)
    if (!branch) return changed
    const action = gitAction(node)
    if (!branch.length && run.pull) {
      // Den Worktree des Pull Requests räumt kein Lauf weg: Er kann dem Menschen gehören.
      if (action?.operation === 'cleanup') return changed
      return pullWorkspace(parts, { ...input, pull: run.pull }).catch(() => ({ reason: 'worktree-missing' as const }))
    }
    if (!branch.length && workflowIsolation(run.definition, node) === 'workspace') {
      if (run.review && !(await cleanRevision(environment, run.review.head))) return changed
      return action?.operation === 'cleanup' ? changed : { cwd: environment }
    }
    try {
      return await isolated(input)
    } catch {
      return unavailable
    }
  }
  return { owned, prepareWorkspace }
}
