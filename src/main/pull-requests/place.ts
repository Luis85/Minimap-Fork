/** Wo ein Pull Request auf dem Rechner liegt und welche Sessions zu ihm gehören (remote-control/13). */
import type { AbsolutePath } from '../../shared/brands'
import type { PrReason, PrResult, PullRequest } from '../../shared/pull-requests'
import type { Catalog } from './files'
import type { createPullRequests } from './index'

type Service = Pick<ReturnType<typeof createPullRequests>, 'list' | 'change'>

/** Warum mit einem Pull Request gerade nichts geht: Es ist offen, welche Kopie seiner Akte gilt, oder sie ließ sich nicht lesen. */
export function lockedBy(
  { conflicts }: Pick<Catalog, 'conflicts'>,
  { id, damage }: PullRequest
): 'copies' | 'damaged' | undefined {
  // Eine beschädigte Datei geht vor: Erst danach steht fest, ob zwei Fassungen bleiben.
  if (conflicts.has(id)) return damage && damage.kind !== 'copies' ? 'damaged' : 'copies'
  return damage?.unread ? 'damaged' : undefined
}

/**
 * `worktree` stammt aus `git worktree list` zum Branch, nie aus dem Datensatz selbst. Das gilt auch für einen Pull Request,
 * den der Rechner nur von der Plattform kennt, etwa aus einer Idee; der Branch eines Forks heißt hier nur zufällig gleich.
 */
export function placeOf(
  items: readonly PullRequest[],
  { conflicts, branches }: Pick<Catalog, 'conflicts' | 'branches'>,
  id: string
): PrResult<{ worktree: string | null; branch: string | null; fork?: true; sessions: string[] }> {
  const pr = items.find((item) => item.id === id)
  if (!pr || pr.closed || pr.merged) return { reason: 'missing' }
  const reason = lockedBy({ conflicts }, pr)
  if (reason) return { reason }
  const { branch, platform, local, sessions = [] } = pr
  const remote = !local && branch && platform && !platform.fork ? branches.get(branch) : undefined
  return {
    value: { worktree: pr.worktree ?? remote ?? null, branch, ...(platform?.fork && { fork: true as const }), sessions }
  }
}

/** Wo jeder offene Pull Request liegt; was sich widerspricht, fehlt. */
export const placesOf = (items: readonly PullRequest[], catalog: Pick<Catalog, 'conflicts' | 'branches'>) =>
  items.flatMap(({ id }) => {
    const place = placeOf(items, catalog, id)
    return 'value' in place ? [{ id, worktree: place.value.worktree, sessions: place.value.sessions }] : []
  })

/** Jeder Pull Request mit seinen ausdrücklich verknüpften Sessions (remote-control/238). */
export const linkedPulls = (items: readonly PullRequest[]) =>
  items.map(({ id, title, branch, platform, merged, closed, sessions = [] }) => ({
    ...{
      id,
      title,
      sessions,
      ...(branch !== null && { branch }),
      ...(platform && { number: platform.number, platform: platform.kind })
    },
    ...(platform?.fork && { fork: true as const }),
    state: merged ? ('merged' as const) : closed ? ('closed' as const) : ('open' as const)
  }))

/** Löst die Sessions; der Grund, wenn es nicht ging. */
export async function unlinkSessions(
  prs: Service,
  root: AbsolutePath,
  { id, sessions }: { id: string; sessions: string[] }
): Promise<PrReason | undefined> {
  const latest = await prs.list(root)
  if ('reason' in latest) return latest.reason
  const pr = latest.value.items.find((item) => item.id === id)
  if (!pr) return 'missing'
  if (!pr.sessions?.some((one) => sessions.includes(one))) return undefined
  const changed = await prs.change(root, latest.value.revision, { kind: 'unlink-session', id, sessions })
  return 'reason' in changed ? changed.reason : undefined
}

/** Verknüpft die Session, wenn der Pull Request noch `same` ist; sonst der Grund. */
export async function linkSession(
  prs: Service,
  root: AbsolutePath,
  { id, session }: { id: string; session: string },
  same: (pr: PullRequest) => boolean = () => true
): Promise<PrReason | undefined> {
  const latest = await prs.list(root)
  if ('reason' in latest) return latest.reason
  const pr = latest.value.items.find((item) => item.id === id)
  if (!pr || !same(pr)) return 'missing'
  if (pr.sessions?.includes(session)) return undefined
  const linked = await prs.change(root, latest.value.revision, { kind: 'link-session', id, session })
  if ('reason' in linked) return linked.reason
  return linked.value.items.find((item) => item.id === id)?.sessions?.includes(session) ? undefined : 'unavailable'
}
