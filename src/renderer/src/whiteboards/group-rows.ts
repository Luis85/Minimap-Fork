/**
 * Der Abschnitt Gruppen der Whiteboard-Seitenleiste (whiteboards/04, Spec Entscheidungen 6,
 * 13 und 14; Clickdummy `tree`): je Gruppe eine Zeile mit Einzug nach Ebene, ein Pfeil nur an
 * Gruppen mit Untergruppen, rechts die Zahl der direkt zugeordneten Boards. Auch leere Gruppen
 * stehen hier. Unter einem zugeklappten Zweig fehlen seine Nachfahren. „Ohne Gruppe“ steht
 * zuletzt. Boards im Baum folgen mit whiteboards/08.
 */
import type { GroupNode } from '../../../shared/whiteboards/group-tree'
import { directCounts, groupTree } from '../../../shared/whiteboards/group-tree'
import type { SideListRow } from '../frame/sidebar-lists'
import type { OverviewView } from './overview-filter'

/** Vorsilbe der Zeilen einer Gruppe; dahinter ihre ID. */
const GROUP_KEY = 'group:'

/** Der Schlüssel der Zeile einer Ansicht. */
export const viewKey = (view: OverviewView): string =>
  view === 'all' || view === 'ungrouped' ? view : `${GROUP_KEY}${view}`

/** Die Ansicht zu einer Zeile; eine fremde Zeile hat keine. */
export function viewOfKey(key: string): OverviewView | undefined {
  if (key === 'all' || key === 'ungrouped') return key
  return key.startsWith(GROUP_KEY) && key.length > GROUP_KEY.length ? key.slice(GROUP_KEY.length) : undefined
}

interface GroupRowsInput {
  groups: readonly GroupNode[]
  boards: readonly { archived: boolean; group?: string | undefined }[]
  collapsed: ReadonlySet<string>
  /** Die Ansicht, die gerade offen ist; ohne (etwa im Editor) keine. */
  current: OverviewView | undefined
}

interface GroupRowsWords {
  ungrouped: string
  count(count: number): string
  expand(name: string): string
  collapse(name: string): string
}

export function groupRows(input: GroupRowsInput, words: GroupRowsWords): SideListRow[] {
  const tree = groupTree(input.groups)
  const counts = directCounts(input.boards)
  const counted = (count: number) => ({ meta: String(count), spokenMeta: words.count(count) })
  const rows: SideListRow[] = []
  const add = (parent: string | undefined, depth: number): void => {
    for (const group of tree.children(parent)) {
      const branch = tree.children(group.id).length > 0
      const open = !input.collapsed.has(group.id)
      rows.push({
        key: viewKey(group.id),
        icon: 'folder',
        title: group.name,
        ...counted(counts.get(group.id) ?? 0),
        current: input.current === group.id,
        ...(depth ? { depth } : {}),
        ...(branch ? { expanded: open, toggleLabel: (open ? words.collapse : words.expand)(group.name) } : {})
      })
      if (branch && open) add(group.id, depth + 1)
    }
  }
  add(undefined, 0)
  const ungrouped = input.boards.filter((board) => !board.archived && board.group === undefined).length
  rows.push({
    key: 'ungrouped',
    icon: 'folder',
    title: words.ungrouped,
    ...counted(ungrouped),
    current: input.current === 'ungrouped'
  })
  return rows
}
