/**
 * Der Worktree eines Laufs, der genau einen Commit eines Pull Requests prüft (checks/05). Er entsteht neu auf einem
 * eigenen Branch, nie im Worktree des Pull Requests, denn dort arbeitet vielleicht jemand. Er gehört dem ersten Lauf,
 * die aufgerufenen teilen ihn, und mit dessen Ende geht er weg, samt allem, was die Schritte darin hinterließen.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { ReadPullTips } from './pull-tip'
import { entryOf, known, permitted, pullSlot, type Prepared, type PullInput } from './pull-workspace'
import { linkedCheckout, read, refusal, save, type Sources } from './slots'

const missing = { reason: 'worktree-missing' } as const

export async function commitWorkspace(parts: Sources, tips: ReadPullTips, input: PullInput): Promise<Prepared> {
  const { environment: root, run, pull, signal } = input
  const slots = read(parts.data)
  if (!slots || !pull.commit) return missing
  const refused = await refusal(parts.git, root)
  if (refused) return refused
  const key = pullSlot(parts, root, run.runId, pull)
  const entry = slots[key]
  if (entry) return known(parts, input, entry)
  const linked = await linkedCheckout(parts, root)
  if (linked) return linked
  // Holt nur, was `origin` für den Branch hat; geprüft wird der Commit des Ereignisses, auch wenn ein neuerer kam.
  const fetched = await tips.remote(root, pull.branch)
  if ('reason' in fetched) return fetched
  if (!(await permitted(input))) return missing
  const made = await parts.create(root, pull.commit, key.slice(0, 10), signal)
  const own = made && (await entryOf(parts, root, made.path, made.branch))
  if (!own || !save(parts.data, key, { ...own, made: true }, 'first')) return missing
  parts.adopt?.(root, own.path)
  await parts.furnish(root, own.path, signal)
  if (!(await permitted(input))) return missing
  return { cwd: own.path }
}

const ENDED: readonly string[] = ['completed', 'stopped', 'cancelled', 'failed', 'rejected']

async function releaseOne(parts: Sources, root: AbsolutePath, { pull, runId, checkpoints }: WorkflowRun) {
  if (!pull?.commit || pull.owner || !ENDED.includes(checkpoints.at(-1)?.state.status ?? '')) return
  const key = pullSlot(parts, root, runId, pull)
  const entry = read(parts.data)?.[key]
  if (!entry?.made || !(await parts.discard(root, entry, pull.commit))) return
  parts.data.workspaces.change((current) => {
    if (!current?.slots[key]) return undefined
    const { [key]: _gone, ...slots } = current.slots
    return { slots }
  })
}

/**
 * Entfernt die Worktrees beendeter Läufe, im Takt der Umgebung. Was sich noch nicht entfernen ließ, etwa weil ein
 * abgebrochenes Skript noch endet, und was ein Absturz stehen ließ, holt der nächste Takt nach.
 */
export async function releaseCommits(parts: Sources, root: AbsolutePath, runs: () => readonly WorkflowRun[]) {
  if (!Object.values(read(parts.data) ?? {}).some((slot) => slot?.made)) return
  for (const run of runs()) await releaseOne(parts, root, run)
}
