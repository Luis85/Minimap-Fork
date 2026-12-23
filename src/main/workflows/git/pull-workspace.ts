/**
 * Der Worktree eines Pull Requests für einen Lauf, den dessen Ereignis startete (workflows/74). Es gibt ihn je Branch
 * einmal: Minimap nimmt den vorhandenen oder legt ihn an, wie jeden anderen. Was darin schon vor dem ersten Schritt des
 * Laufs geändert war, gehört jemand anderem, und der Schritt hält vor dem Senden an. Danach merkt sich der Lauf den
 * Ordner; was seine eigene Session dort liegen lässt, hält weder den nächsten Schritt noch das Fortsetzen auf.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { uncommittedOf } from '../../../shared/git/worktree-details'
import { parseWorktreeList } from '../../../shared/git/worktree-output'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import type { GitWorkflow } from '../../ports/git'
import { checkout, type Checkout } from '../../ports/workflow-profile'
import type { PrepareWorkspace } from '../executor'
import { output, read, safe, save, text, verified, type Sources } from './slots'

type Input = Parameters<PrepareWorkspace>[0] & { pull: PullOrigin }
type Prepared = Awaited<ReturnType<PrepareWorkspace>>

const missing = { reason: 'worktree-missing' } as const
const HASH = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/

const hashOf = (value: string | undefined) => (value && HASH.test(value) ? value : undefined)

/** Der Stand des Branches: der lokale, sonst der von `origin`, wie ihn das letzte Holen ließ. */
export async function tipOf(git: Pick<GitWorkflow, 'tip' | 'remoteTip'>, root: AbsolutePath, branch: string) {
  return hashOf(text(await git.tip(root, branch))) ?? hashOf(text(await git.remoteTip(root, branch)))
}

/** Wo der Branch ausgecheckt ist; `undefined` ohne lesbare Liste, `null`, wenn nirgends. */
async function treeOf(parts: Sources, root: AbsolutePath, branch: string) {
  const listed = text(await parts.git.listWorktrees(root))
  const rows = listed ? parseWorktreeList(listed) : undefined
  if (!rows) return undefined
  const at = rows.findIndex((entry) => entry.branch === branch)
  const entry = rows[at]
  // Git nennt den Haupt-Checkout immer zuerst.
  return entry ? { path: entry.path, main: at === 0, usable: !entry.prunable && !entry.bare } : null
}

/** Ohne geänderte und ohne neue Dateien; was sich nicht lesen lässt, gilt nicht als sauber. */
async function clean(parts: Sources, folder: string) {
  const status = output(await parts.git.status(folder))
  return status !== undefined && uncommittedOf(status)?.files.length === 0
}

async function entryOf(parts: Sources, root: AbsolutePath, path: string, branch: string) {
  const parsed = v.safeParse(checkout, { path: await parts.real(path), branch })
  return parsed.success && (await verified(parts, root, parsed.output)) ? parsed.output : undefined
}

async function make(parts: Sources, input: Input, key: string): Promise<Checkout | undefined> {
  const { environment: root, signal, pull } = input
  const local = hashOf(text(await parts.git.tip(root, pull.branch)))
  const base = local ?? hashOf(text(await parts.git.remoteTip(root, pull.branch)))
  if (!base || signal?.aborted || (input.stillAllowed && !(await input.stillAllowed()))) return undefined
  const made = await parts.create(root, base, key.slice(0, 10), signal, { branch: pull.branch, existing: !!local })
  return made && entryOf(parts, root, made.path, pull.branch)
}

/** Der gemerkte Ordner des Laufs, auch mit Änderungen: Sie sind seine eigenen. */
async function known(parts: Sources, input: Input, entry: Checkout): Promise<Prepared> {
  const { environment: root, command, pull } = input
  const valid = entry.branch === pull.branch && (await verified(parts, root, entry))
  // Beim Fortsetzen ist der Auftrag schon draußen: ungewiss, nicht wiederholbar.
  if (!valid) return command.kind === 'resume' ? { reason: 'changed' } : missing
  parts.adopt?.(root, entry.path)
  return { cwd: entry.path }
}

/** Der Worktree für einen Schritt des Laufs oder warum er anhält; in einem fremden Stand ändert sich nichts. */
export async function pullWorkspace(parts: Sources, input: Input): Promise<Prepared> {
  const { environment: root, run, pull } = input
  const slots = read(parts.data)
  if (!slots || !(await safe(parts.git, root))) return missing
  const key = parts.hash(JSON.stringify([root, pull.owner ?? run.runId, 'pull', pull.number]))
  const entry = slots[key]
  if (entry) return known(parts, input, entry)
  const found = await treeOf(parts, root, pull.branch)
  if (found === undefined) return missing
  if (found?.main) return { reason: 'branch-in-main' }
  if (found && !found.usable) return missing
  if (found && !(await safe(parts.git, found.path))) return missing
  if (found && !(await clean(parts, found.path))) return { reason: 'worktree-changed' }
  const taken = found ? await entryOf(parts, root, found.path, pull.branch) : await make(parts, input, key)
  if (!taken || !save(parts.data, key, taken, 'first')) return missing
  parts.adopt?.(root, taken.path)
  return { cwd: taken.path }
}
