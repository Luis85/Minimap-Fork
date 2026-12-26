import type { RemoteRow } from '../../../../shared/remote'
import type { SessionStatus } from '../../../../shared/session'
import { treesOf, type ChatTree } from './tree'

const order: readonly SessionStatus[] = ['needs-you', 'running', 'free']

/** Wonach die Übersicht gruppiert und worin sie sortiert; das erste ist die Vorgabe. `none`: eine Liste. */
export const chatGroupings = ['status', 'project', 'pull', 'none'] as const
export const chatSorts = ['newest', 'oldest', 'title'] as const
export interface ChatOrder {
  group: (typeof chatGroupings)[number]
  sort: (typeof chatSorts)[number]
}
export const usualOrder = (): ChatOrder => ({ group: 'status', sort: 'newest' })

/**
 * Eine Gruppe der Übersicht. `by` sagt, was ihre Überschrift nennt: die Favoriten, einen Status, ein Projekt oder einen
 * Pull Request (ohne ihn der Rest), sonst nichts Gemeinsames.
 */
export type ChatGroup = { key: string; trees: ChatTree[] } & (
  | { by: 'favorite' }
  | { by: 'none' }
  | { by: 'status'; status: SessionStatus }
  | { by: 'project'; project: string }
  | { by: 'pull'; pull: RemoteRow['pull'] }
)

export const isFavorite = ({ members }: ChatTree): boolean => members.some(({ favorite }) => favorite)

/** Der Stern eines Gesprächs im Dokument. */
export const starOf = ({ root }: ChatTree): string => 'star-' + root.id

/** Wie lange das ganze Gespräch ruht; wovon es niemand weiß, steht am Ende. */
const quiet = ({ members }: ChatTree): number | undefined => {
  const known = members.flatMap(({ quietMs }) => quietMs ?? [])
  return known.length ? Math.min(...known) : undefined
}

function sorted(trees: readonly ChatTree[], sort: ChatOrder['sort']): ChatTree[] {
  if (sort === 'title') return trees.toSorted((a, b) => a.root.title.localeCompare(b.root.title))
  const direction = sort === 'oldest' ? -1 : 1
  const age = (tree: ChatTree): number => {
    const ms = quiet(tree)
    return ms === undefined ? Number.MAX_VALUE : ms * direction
  }
  return trees.toSorted((a, b) => age(a) - age(b))
}

/** Der Pull Request eines Gesprächs: der des Chats, der dich am ehesten braucht, sonst einer aus seinen Zweigen. */
const pullOf = ({ front, members }: ChatTree): RemoteRow['pull'] =>
  front.pull ?? members.find(({ pull }) => pull !== undefined)?.pull

function grouped(trees: readonly ChatTree[], group: ChatOrder['group']): ChatGroup[] {
  if (group === 'status')
    return order.map((status) => ({
      by: 'status',
      key: status,
      status,
      trees: trees.filter(({ front }) => front.status === status)
    }))
  if (group === 'project')
    return projectsOf(trees.map(({ front }) => front)).map((project) => ({
      by: 'project',
      key: 'project:' + project,
      project,
      trees: trees.filter(({ front }) => front.project === project)
    }))
  if (group === 'none') return [{ by: 'none', key: 'none', trees: [...trees] }]
  const pulls = new Map(trees.flatMap((tree) => pullOf(tree) ?? []).map((pull) => [pull.id, pull]))
  const withPull: ChatGroup[] = [...pulls.values()].map((pull) => ({
    by: 'pull',
    key: pull.id,
    pull,
    trees: trees.filter((tree) => pullOf(tree)?.id === pull.id)
  }))
  return [...withPull, { by: 'pull', key: 'none', pull: undefined, trees: trees.filter((tree) => !pullOf(tree)) }]
}

/** Die Gespräche der Übersicht: oben die Favoriten, jedes nur dort, darunter die Gruppen, in denen etwas steht. */
export function sessionGroups(rows: readonly RemoteRow[], { group, sort }: ChatOrder = usualOrder()): ChatGroup[] {
  const trees = sorted(treesOf(rows), sort)
  const favorites: ChatGroup = { by: 'favorite', key: 'favorite', trees: trees.filter(isFavorite) }
  const others = trees.filter((tree) => !isFavorite(tree))
  return [favorites, ...grouped(others, group)].filter((found) => found.trees.length > 0)
}

/** Ein Statuswort am Anfang einer Zeile; im Satz steht es klein. */
export const leading = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

/** Die Projekte der Liste nach dem Alphabet, für den Filter. */
export const projectsOf = (rows: readonly RemoteRow[]): string[] =>
  [...new Set(rows.map((row) => row.project))].sort((a, b) => a.localeCompare(b))

/** Ob der Ort der Session oder ihr geschlossenes Projekt nur Lesen erlaubt, egal welche Rechte das Handy hat. */
export const isReadOnly = ({ closed, place }: Pick<RemoteRow, 'closed' | 'place'>): boolean =>
  closed === true || (place !== undefined && place !== 'chat' && place !== 'terminal')
