/**
 * Eine Liste als Baum (remote-control/317): in welcher Folge die Einträge stehen, was zugeklappt ist und wie tief sie
 * eingerückt sind. Weiß nichts darüber, was ein Eintrag ist.
 */

/** Was die Liste von einem Eintrag wissen muss. */
export interface TreeItem {
  id: string
  /** Unter wem er steht; fehlt der in der Liste, steht er oben. */
  under?: string | undefined
  /** Sein Platz in der eigenen Reihenfolge; ohne ist er neu und steht darin oben. */
  place?: number | undefined
  /** So lange liegt seine letzte Aktivität zurück; ohne steht er am Ende. */
  quietMs?: number | undefined
}
/** `stack`: Den Baum gibt der Aufbau vor, nicht der Nutzer; Geschwister stehen nach Aktivität. */
export const treeSorts = ['activity', 'own', 'stack'] as const
export type TreeSort = (typeof treeSorts)[number]

/** Was zugeklappt ist; `before`: was es war, bevor alles zugeklappt wurde. */
export interface TreeFolds {
  shut: readonly string[]
  before?: readonly string[] | undefined
}

export interface TreeRow<Item> {
  item: Item
  /** 0 für die oberste Ebene. */
  depth: number
  /** Alle darunter, auch tiefer. */
  below: Item[]
  shut: boolean
}

/** Wohin ein Eintrag kommt: neben `at` auf dessen Ebene, unter ihn, oder nach ganz oben auf die oberste. */
export type TreeSpot = { how: 'before' | 'after' | 'into'; at: string } | { how: 'top' }

interface Node<Item> {
  item: Item
  kids: Node<Item>[]
  below: Item[]
  /** Das Neueste in ihm und allem darunter. */
  quiet: number
}

/** Die obersten Einträge mit allem, was darunter steht, geordnet; auch unter Geschwistern gilt dieselbe Regel. */
function treeOf<Item extends TreeItem>(items: readonly Item[], sort: TreeSort): Node<Item>[] {
  const known = new Set(items.map(({ id }) => id))
  const inside = new Map<string, Item[]>()
  for (const item of items) {
    const above = item.under !== undefined && known.has(item.under) ? item.under : ''
    inside.set(above, [...(inside.get(above) ?? []), item])
  }
  function level(id: string): Node<Item>[] {
    const nodes = (inside.get(id) ?? []).map((item): Node<Item> => {
      const kids = level(item.id)
      const below = kids.flatMap((kid) => [kid.item, ...kid.below])
      return { item, kids, below, quiet: Math.min(item.quietMs ?? Infinity, ...kids.map(({ quiet }) => quiet)) }
    })
    const newest = (a: Node<Item>, b: Node<Item>): number => (a.quiet === b.quiet ? 0 : a.quiet - b.quiet)
    if (sort !== 'own') return nodes.sort(newest)
    return nodes.sort((a, b) => (a.item.place ?? -1) - (b.item.place ?? -1) || newest(a, b))
  }
  return level('')
}

/** Die Zeilen von oben nach unten; was unter Zugeklapptem steht, fehlt. */
export function treeRows<Item extends TreeItem>(
  items: readonly Item[],
  sort: TreeSort,
  { shut }: TreeFolds
): TreeRow<Item>[] {
  const closed = new Set(shut)
  const rows = (nodes: Node<Item>[], depth: number): TreeRow<Item>[] =>
    nodes.flatMap(({ item, kids, below }) => {
      const row = { item, depth, below, shut: below.length > 0 && closed.has(item.id) }
      return row.shut ? [row] : [row, ...rows(kids, depth + 1)]
    })
  return rows(treeOf(items, sort), 0)
}

export function toggled({ shut, before }: TreeFolds, id: string): TreeFolds {
  return { shut: shut.includes(id) ? shut.filter((one) => one !== id) : [...shut, id], before }
}

/** `none`: Es gibt keinen Baum. `shut`: Nur noch die obersten stehen da. */
export function foldState(items: readonly TreeItem[], { shut }: TreeFolds): 'none' | 'open' | 'shut' {
  const tops = treeOf(items, 'activity').filter(({ kids }) => kids.length)
  if (!tops.length) return 'none'
  return tops.every(({ item }) => shut.includes(item.id)) ? 'shut' : 'open'
}

/** Klappt alles zu, auf jeder Ebene; ist alles zu, steht danach wieder da, was davor offen war. */
export function foldedAll(items: readonly TreeItem[], folds: TreeFolds): TreeFolds {
  if (foldState(items, folds) === 'shut') return { shut: folds.before ?? [] }
  const known = new Set(items.map(({ id }) => id))
  const parents = new Set(items.flatMap(({ under }) => (under !== undefined && known.has(under) ? [under] : [])))
  return { shut: [...parents], before: folds.shut }
}
