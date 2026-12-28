/** Gespräche umstellen (remote-control/210), rein: neben wem eines danach steht und wie die Reihenfolge dann ist. */
import type { RemoteRow } from '../../../../shared/remote'

/** Neben welchem Gespräch das von der Stelle `from` steht, wenn es an die Stelle `to` kommt. */
export interface Beside {
  beside: string
  side: 'before' | 'after'
}
export function besideAt(ids: readonly string[], from: number, to: number): Beside | undefined {
  const rest = ids.toSpliced(from, 1)
  const above = rest[to - 1]
  if (above !== undefined) return { beside: above, side: 'after' }
  const [first] = rest
  return first === undefined ? undefined : { beside: first, side: 'before' }
}

/** Die Zeilen mit ihrem neuen Platz, bevor die nächste Liste ihn sagt; gerechnet wie am Rechner. */
export function movedBeside(rows: readonly RemoteRow[], id: string, { beside, side }: Beside): RemoteRow[] {
  const order = rows
    .toSorted((a, b) => (a.rank ?? -1) - (b.rank ?? -1))
    .flatMap((row) => (row.id === id ? [] : [row.id]))
  const at = order.indexOf(beside)
  if (at < 0) return [...rows]
  const places = new Map(order.toSpliced(side === 'before' ? at : at + 1, 0, id).map((one, rank) => [one, rank]))
  return rows.map((row) => ({ ...row, rank: places.get(row.id) }))
}
