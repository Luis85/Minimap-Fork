/**
 * Zu welchen Features ein Pull Request nach seinem Datensatz gehört (workflows/88), mit der Regel aus
 * `src/shared/pull-request-features.ts`. Es gilt der Datensatz im Worktree seines Branches, sonst der im geöffneten Ordner. Gelesen wird im selben Durchgang wie GitHub
 * (`watch.ts`); lässt sich dabei etwas nicht lesen, bleibt das zuletzt Gelesene.
 */
import type { AbsolutePath } from '../../shared/brands'
import { githubOf, samePullRequest } from '../../shared/pr-platform'
import { featureFoldersOf } from '../../shared/pull-request-features'
import type { PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import type { PullsRead, WatchedPull } from '../ports/pull-request-watch'
import { checkouts, recordsIn } from './files'
import { recordMemory } from './record-memory'

interface Parts {
  files: Pick<EnvironmentFiles, 'list' | 'readText' | 'dataFolder' | 'guarded'>
  git: Git
  /** Der Ordner des Backlogs in diesem Projekt. */
  backlogOf(root: AbsolutePath): Promise<string>
}
type Reading = Pick<PullsRead, 'repository' | 'pulls'>

function isFor(pr: PullRequest, { branch, number }: WatchedPull, repository: string) {
  if (!pr.platform) return pr.branch === branch
  const github = githubOf(pr)
  return !!github && samePullRequest(github, { repository, number })
}

export function createRecordFeatures({ files, git, backlogOf }: Parts) {
  const memory = recordMemory(files)
  const known = new Map<AbsolutePath, ReadonlyMap<number, readonly string[]>>()

  async function refresh(root: AbsolutePath, { repository, pulls }: Reading): Promise<void> {
    const before = known.get(root)
    const branches = await checkouts(root, git)
    const shared = await recordsIn(memory, root)

    /** Im Worktree nur, was zu ihm gehören kann: sein Datensatz im geöffneten Ordner oder einer, den es dort nicht gibt. */
    async function featuresOf(pull: WatchedPull): Promise<readonly string[]> {
      const fits = (item: PullRequest) => isFor(item, pull, repository)
      const own = shared.items.find(fits)
      const tree = branches.get(pull.branch)
      const others = new Set(shared.items.flatMap(({ id }) => (id === own?.id ? [] : [id])))
      const apart = tree && tree !== root ? await recordsIn(memory, tree, (id) => !others.has(id)) : undefined
      const found = apart?.items.find(fits) ?? own
      // Nur Namen brauchen den Ordner des Backlogs: Ohne lesbare Konfiguration zählen die Tickets weiter.
      const backlog = found?.features?.length ? await backlogOf(root).catch(() => undefined) : ''
      if (backlog === undefined) return before?.get(pull.number) ?? []
      if (found && !apart?.unread) return featureFoldersOf(found, backlog)
      return shared.unread || apart?.unread ? (before?.get(pull.number) ?? []) : []
    }

    const next = new Map<number, readonly string[]>()
    for (const pull of pulls) if (pull.open && !pull.fork) next.set(pull.number, await featuresOf(pull))
    known.set(root, next)
    memory.tidy(root, branches.values())
  }

  return {
    refresh: (root: AbsolutePath, reading: Reading) => refresh(root, reading).catch(() => undefined),
    of: (root: AbsolutePath, number: number): readonly string[] => known.get(root)?.get(number) ?? []
  }
}
