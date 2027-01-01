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

/** Der erste vergebliche Versuch wartet nur auf den nächsten Takt, ab dem zweiten so lange, dann jedes Mal doppelt. */
const RETRY_MS = 10_000
const RETRY_MAX_MS = 5 * 60_000

interface Failed {
  /** Welcher Worktree in welchem Stand des Laufs: Ein neuer versucht es sofort. */
  stand: string
  wait: number
  next: number
}

/** Wann ein Versuch wieder dran ist, je Eintrag; ein Neustart weiß nichts davon und versucht es sofort. */
function createRetries(now: () => number = () => performance.now()) {
  const failed = new Map<string, Failed>()
  return {
    isDue(key: string, stand: string): boolean {
      const last = failed.get(key)
      return !last || last.stand !== stand || now() >= last.next
    },
    failed(key: string, stand: string): void {
      const last = failed.get(key)
      const wait = last?.stand === stand ? Math.min(last.wait * 2 || RETRY_MS, RETRY_MAX_MS) : 0
      failed.set(key, { stand, wait, next: now() + wait })
    },
    done: (key: string) => void failed.delete(key)
  }
}
type Retries = ReturnType<typeof createRetries>

async function releaseOne(
  parts: Sources,
  retries: Retries,
  root: AbsolutePath,
  { pull, runId, checkpoints }: WorkflowRun
) {
  const latest = checkpoints.at(-1)
  if (!pull?.commit || pull.owner || !ENDED.includes(latest?.state.status ?? '')) return
  const key = pullSlot(parts, root, runId, pull)
  const entry = read(parts.data)?.[key]
  if (!entry?.made) return
  const stand = JSON.stringify([entry.path, entry.branch, latest?.sequence])
  if (!retries.isDue(key, stand)) return
  if (!(await parts.discard(root, entry, pull.commit))) return retries.failed(key, stand)
  retries.done(key)
  parts.data.workspaces.change((current) => {
    if (!current?.slots[key]) return undefined
    const { [key]: _gone, ...slots } = current.slots
    return { slots }
  })
}

/**
 * Entfernt die Worktrees beendeter Läufe, im Takt der Umgebung. Was sich noch nicht entfernen ließ, etwa weil ein
 * abgebrochenes Skript noch endet, und was ein Absturz stehen ließ, holt der nächste Takt nach; bleibt es dabei, etwa weil
 * der Löschschutz ihn hält, versucht er es immer seltener (remote-control/538).
 */
export function commitReleases(parts: Sources) {
  const retries = createRetries(parts.now)
  return async (root: AbsolutePath, runs: () => readonly WorkflowRun[]): Promise<void> => {
    if (!Object.values(read(parts.data) ?? {}).some((slot) => slot?.made)) return
    for (const run of runs()) await releaseOne(parts, retries, root, run)
  }
}
