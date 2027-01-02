/**
 * Die eigene Ordnung des Backlogs auf dem Handy vorausgerechnet (remote-control/318), mit derselben Regel wie am Rechner.
 * Was der Rechner antwortet, gilt.
 */
import { moved, openAbove, type OwnOrder } from '../../../../shared/remote/own-order'
import type { RemoteArrangement, RemotePull } from '../../../../shared/remote/pulls'
import { treeRows, type TreeSort } from '../tree-list'

/** Wo ein Pull Request steht: unter wem und an welcher Stelle. */
export interface PullPlace {
  under: string | undefined
  place: number | undefined
}

/** Dieselbe Zeile an diesem Platz. */
export function placed({ under: _under, place: _place, ...row }: RemotePull, at: PullPlace): RemotePull {
  const { under, place } = at
  return { ...row, ...(under !== undefined && { under }), ...(place !== undefined && { place }) }
}

export const placesOf = (rows: readonly RemotePull[]): ReadonlyMap<string, PullPlace> =>
  new Map(rows.map(({ id, under, place }) => [id, { under, place }]))

/** Die Plätze nach dem Schritt; geht er nicht, bleiben sie. Andere Projekte haben ihre eigene Ordnung. */
export function placesAfter(
  rows: readonly RemotePull[],
  { pull, spot, seen }: RemoteArrangement
): ReadonlyMap<string, PullPlace> {
  const own = rows.find(({ id }) => id === pull)
  const inside = rows.filter(({ project }) => project === own?.project)
  const open = new Set(inside.map(({ id }) => id))
  const before: OwnOrder = {
    under: Object.fromEntries(inside.flatMap(({ id, under }) => (under === undefined ? [] : [[id, under]]))),
    order: inside
      .filter(({ place }) => place !== undefined)
      .toSorted((a, b) => (a.place ?? 0) - (b.place ?? 0))
      .map(({ id }) => id)
  }
  const isOpen = (id: string): boolean => open.has(id)
  const after = spot.how === 'back' ? undefined : moved(before, pull, spot, { seen, isOpen })
  if (!after) return placesOf(rows)
  const ranks = new Map(after.order.map((id, rank) => [id, rank]))
  return new Map([
    ...placesOf(rows),
    ...inside.map(({ id }): [string, PullPlace] => [id, { under: openAbove(after, id, isOpen), place: ranks.get(id) }])
  ])
}

/** Was sich an der Stelle eines Pull Requests ohne Ziehen ändern lässt. */
export interface PullWays {
  /** Der oberste seiner Ebene, wenn die eigene Reihenfolge gilt und er es nicht selbst ist. */
  first?: string | undefined
  /** Er steht unter einem anderen. */
  nested: boolean
  /** Es gibt einen, unter den er passt. */
  nestable: boolean
  /** Alle, unter die er passt: nicht er selbst, nichts unter ihm und nicht, unter wem er schon steht. */
  choices: () => RemotePull[]
}

export function pullWays(rows: readonly RemotePull[], sort: TreeSort): ReadonlyMap<string, PullWays> {
  const tree = treeRows(rows, sort, { shut: [] })
  return new Map(
    tree.map(({ item: { id }, depth, below }, at): [string, PullWays] => {
      const above = tree.findLastIndex((row, one) => one < at && row.depth < depth)
      const first = tree[above + 1]?.item.id
      const fixed = new Set([id, tree[above]?.item.id, ...below.map((one) => one.id)])
      const fits = (one: RemotePull): boolean => !fixed.has(one.id)
      return [
        id,
        {
          first: sort === 'own' && first !== id ? first : undefined,
          nested: above >= 0,
          nestable: rows.some(fits),
          choices: () => tree.map(({ item }) => item).filter(fits)
        }
      ]
    })
  )
}
