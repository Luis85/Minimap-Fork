/**
 * Was sich zwischen zwei Ständen des Boards geändert hat (workflow-board/71), für den Strom `board.watch`: Nach dem
 * ganzen Stand gehen nur neue und geänderte Tickets und Features hinaus, denn ein großes Board wiegt viele Megabyte.
 * `applyBoardChange` setzt daraus den nächsten Stand zusammen; ein unverändertes Ticket bleibt dasselbe Objekt. Rein.
 */
import { listChange, type ListChange } from '../util/list-change'
import type { WorkflowSnapshot } from './model'

/** Alles außer Tickets und Features steht ganz darin; was dort fehlt, fehlt auch im neuen Stand. */
export interface BoardChange extends Omit<WorkflowSnapshot, 'features' | 'tickets'> {
  features: ListChange<WorkflowSnapshot['features'][number]>
  tickets: ListChange<WorkflowSnapshot['tickets'][number]>
}

interface Listed {
  readonly path: string
}

const pathOf = ({ path }: Listed): string => path

function applyList<T extends Listed>(before: readonly T[], { changed, order }: ListChange<T>): T[] {
  const items = new Map(before.map((item) => [item.path, item]))
  for (const item of changed) items.set(item.path, item)
  return (order ?? before.map(({ path }) => path)).flatMap((path) => items.get(path) ?? [])
}

/** Die Änderung von `before` zu `after`. */
export function boardChange(before: WorkflowSnapshot, after: WorkflowSnapshot): BoardChange {
  return {
    ...after,
    features: listChange(before.features, after.features, pathOf),
    tickets: listChange(before.tickets, after.tickets, pathOf)
  }
}

/** Der Stand nach der Änderung; `before` ist der Stand, zu dem sie gehört. */
export function applyBoardChange(before: WorkflowSnapshot, change: BoardChange): WorkflowSnapshot {
  return {
    ...change,
    features: applyList(before.features, change.features),
    tickets: applyList(before.tickets, change.tickets)
  }
}
