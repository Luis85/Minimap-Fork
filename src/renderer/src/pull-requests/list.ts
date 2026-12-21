import type { PullRequest } from '../../../shared/pull-requests'

export function shift(ids: readonly string[], id: string, to: number): string[] | undefined {
  const from = ids.indexOf(id)
  if (from < 0 || from === to || to < 0 || to >= ids.length) return undefined
  const result = [...ids]
  result.splice(from, 1)
  result.splice(to, 0, id)
  return result
}

type Rankable = Pick<PullRequest, 'id' | 'closed' | 'merged' | 'stage'>
export const active = (p: Rankable) => !p.closed && !p.merged
export function priorityGroup(rows: readonly Rankable[], item: Rankable, board: boolean) {
  return rows.filter((p) => active(p) && (!board || item.stage === p.stage)).map((p) => p.id)
}

type Branch = Pick<PullRequest, 'id' | 'base' | 'branch'>
export function dependencies<T extends Branch>(items: readonly T[], item: T) {
  const children = item.branch ? items.filter((p) => p.base === item.branch && p.id !== item.id) : []
  const seen = new Set<string>()
  let current: T | undefined = item
  let parent: T | undefined
  while (current?.base) {
    const base: string = current.base
    const candidates = items.filter((p) => p.branch === base)
    if (seen.has(base) || candidates.length > 1) return { parent: undefined, children, ambiguous: true }
    seen.add(base)
    current = candidates[0]
    parent ??= current
  }
  return { parent, children, ambiguous: false }
}

export const stages = ['ideation', 'design', 'refinement', 'in-development', 'in-review'] as const
export const filters = ['all', 'mine', 'participating', 'review', 'favorites', 'blocked', 'local'] as const
export type Filter = (typeof filters)[number]
export function matchesFilter(p: PullRequest, filter: Filter, login: string | null) {
  const labels = p.github?.labels ?? []
  switch (filter) {
    case 'all':
      return true
    case 'favorites':
      return p.favorite
    case 'mine':
      return login !== null && (p.owner === login || p.github?.author === login)
    case 'participating':
      return login !== null && labels.includes('contributor:' + login)
    case 'review':
      return p.stage === 'in-review' || labels.includes('ready-for-feedback')
    case 'local':
      return !p.github
    case 'blocked':
      return p.blockers.length > 0 || labels.includes('blocked')
  }
}

export function nameOf(pr: PullRequest) {
  return (pr.github ? '#' + pr.github.number + ' ' : '') + pr.title
}
