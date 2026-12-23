/**
 * Der aktuelle Stand des Branches eines Pull Requests, bevor ein Lauf ihn übernimmt (workflows/74, ADR 0029): Minimap
 * holt genau diesen Branch von `origin` und vergleicht ihn mit dem lokalen. Hier ändert sich nur `origin/<branch>`.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { GitWorkflow } from '../../ports/git'
import { text } from './slots'

const HASH = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/
const hashOf = (value: string | undefined) => (value && HASH.test(value) ? value : undefined)

/** Der geholte Kopf und der lokale Branch dazu; `behind`: Der lokale ist ein Vorfahr des geholten. */
export interface PullTip {
  head: string
  local?: string | undefined
  behind: boolean
}
type Missed = { reason: 'fetch-failed' | 'branch-diverged' | 'worktree-missing' }
export type ReadPullTip = (root: AbsolutePath, branch: string) => Promise<PullTip | Missed>

export async function localTip(git: Pick<GitWorkflow, 'tip'>, root: AbsolutePath, branch: string) {
  return hashOf(text(await git.tip(root, branch)))
}

async function compare(git: GitWorkflow, root: AbsolutePath, branch: string): Promise<PullTip | Missed> {
  const head = hashOf(text(await git.remoteTip(root, branch)))
  if (!head) return { reason: 'worktree-missing' }
  const local = await localTip(git, root, branch)
  if (!local) return { head, behind: false }
  const ahead = await git.isMerged(root, head, local)
  if ('value' in ahead && ahead.value) return { head, local, behind: false }
  const behind = await git.isMerged(root, local, head)
  if ('reason' in ahead || 'reason' in behind) return { reason: 'worktree-missing' }
  return behind.value ? { head, local, behind: true } : { reason: 'branch-diverged' }
}

/** Gleichzeitige Schritte zum selben Branch teilen ein Holen: Zwei zugleich stritten um dieselbe Referenz. */
export function pullTips(parts: { readonly git: GitWorkflow }): ReadPullTip {
  const running = new Map<string, ReturnType<GitWorkflow['fetchBranch']>>()
  return async (root, branch) => {
    const key = JSON.stringify([root, branch])
    const shared = running.get(key) ?? parts.git.fetchBranch(root, branch).finally(() => running.delete(key))
    running.set(key, shared)
    return 'value' in (await shared) ? compare(parts.git, root, branch) : { reason: 'fetch-failed' }
  }
}
