/** Nach welcher Zeile des Verlaufs die Karten der Berichte stehen (remote-control/143). */
import type { RemoteHistory } from '../../../../shared/remote'
import type { RemotePageRow } from '../../../../shared/remote/page-row'

/** `keys`: wo die Zeilen beginnen, aufsteigend. Eine Karte steht nach der letzten Zeile, die vor ihrer Stelle beginnt. */
export function pagesIn(keys: readonly number[], pages: RemoteHistory['pages']): Map<number, RemotePageRow[]> {
  const after = new Map<number, RemotePageRow[]>()
  for (const { at, page } of pages ?? []) {
    const key = keys.findLast((start) => start < at) ?? keys[0]
    if (key !== undefined) after.set(key, [...(after.get(key) ?? []), page])
  }
  return after
}
