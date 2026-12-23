/**
 * Die Work Items als Baum (azure-devops/05), rein und ohne Rekursion: Die Eltern stehen in Dateien, die jeder ändern
 * kann. Fehlt ein Elternteil oder zeigt es im Kreis, steht das Work Item oben, statt zu fehlen.
 */
import type { BacklogItem } from '../../../shared/azure-devops/backlog'

export interface BacklogFilter {
  query: string
  /** Leer heißt alle. */
  type: string
  state: string
}

/** Eine sichtbare Zeile; `node` und `parentKey` braucht die Tastatur (`sessions/session-tree-keys.ts`). */
export interface BacklogRow {
  node: { key: string }
  parentKey: string | undefined
  item: BacklogItem
  /** Ab 1. */
  level: number
  /** Der Platz unter den sichtbaren Geschwistern, ab 1, und wie viele es sind. */
  position: number
  size: number
  /** Kinder in der ganzen Liste. */
  count: number
  /** Fehlt ohne Kinder. */
  expanded: boolean | undefined
  /** Kein Treffer des Filters, nur Elternteil eines Treffers. */
  context: boolean
}

export interface BacklogTree {
  items: readonly BacklogItem[]
  /** Nur Eltern aus der Liste, ohne Kreise. */
  parents: ReadonlyMap<number, number>
  children: ReadonlyMap<number | undefined, readonly BacklogItem[]>
}

/** Löst jeden Kreis bei seiner kleinsten Nummer; die steht dann oben. */
function cutCycles(items: readonly BacklogItem[], parents: Map<number, number>): void {
  const walked = new Set<number>()
  for (const { id } of items) {
    const way: number[] = []
    let at: number | undefined = id
    while (at !== undefined && !walked.has(at)) {
      walked.add(at)
      way.push(at)
      at = parents.get(at)
    }
    const start = at === undefined ? -1 : way.indexOf(at)
    if (start >= 0) parents.delete(way.slice(start).reduce((one, other) => Math.min(one, other)))
  }
}

export function backlogTree(items: readonly BacklogItem[]): BacklogTree {
  const known = new Set(items.map(({ id }) => id))
  const parents = new Map<number, number>()
  for (const { id, parent } of items) if (parent !== undefined && known.has(parent)) parents.set(id, parent)
  cutCycles(items, parents)
  const children = new Map<number | undefined, BacklogItem[]>()
  for (const item of items) {
    const parent = parents.get(item.id)
    const group = children.get(parent)
    if (group) group.push(item)
    else children.set(parent, [item])
  }
  return { items, parents, children }
}

export const isFiltering = ({ query, type, state }: BacklogFilter): boolean => !!(query.trim() || type || state)

/** Alle Work Items mit Kindern: So sieht „Alle zuklappen“ aus. */
export const parentIds = (tree: BacklogTree): Set<number> => new Set(tree.parents.values())

function hitsOf(items: readonly BacklogItem[], { query, type, state }: BacklogFilter): Set<number> {
  const words = query.trim().toLowerCase()
  const hits = items.filter(
    (item) =>
      (!type || item.type === type) &&
      (!state || item.state === state) &&
      `${item.id} ${item.title ?? ''}`.toLowerCase().includes(words)
  )
  return new Set(hits.map(({ id }) => id))
}

/** Treffer und alles darüber. */
function withParents(hits: ReadonlySet<number>, parents: ReadonlyMap<number, number>): Set<number> {
  const shown = new Set<number>()
  for (const hit of hits)
    for (let id: number | undefined = hit; id !== undefined && !shown.has(id); id = parents.get(id)) shown.add(id)
  return shown
}

/** Die sichtbaren Zeilen von oben nach unten. Mit Filter gilt `closed` nicht: Jeder Treffer ist zu sehen. */
export function backlogRows(tree: BacklogTree, filter: BacklogFilter, closed: ReadonlySet<number>): BacklogRow[] {
  const filtering = isFiltering(filter)
  const hits = hitsOf(tree.items, filter)
  const shown = withParents(hits, tree.parents)
  const rows: BacklogRow[] = []
  const level = (parent: BacklogRow | undefined): BacklogRow[] => {
    const items = (tree.children.get(parent?.item.id) ?? []).filter(({ id }) => shown.has(id))
    return items.map((item, index) => {
      const count = tree.children.get(item.id)?.length ?? 0
      return {
        node: { key: String(item.id) },
        parentKey: parent?.node.key,
        item,
        level: (parent?.level ?? 0) + 1,
        position: index + 1,
        size: items.length,
        count,
        expanded: count ? filtering || !closed.has(item.id) : undefined,
        context: !hits.has(item.id)
      }
    })
  }
  const waiting = level(undefined).reverse()
  for (let row = waiting.pop(); row; row = waiting.pop()) {
    rows.push(row)
    if (row.expanded) for (const child of level(row).reverse()) waiting.push(child)
  }
  return rows
}
