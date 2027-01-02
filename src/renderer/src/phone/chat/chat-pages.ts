/** Nach welcher Zeile des Verlaufs die Karten der Berichte stehen (remote-control/143) und unter welcher ihr kleines Zeichen (254). */
import type { RemoteHistory } from '../../../../shared/remote'
import type { RemotePageRow } from '../../../../shared/remote/page-row'
import type { chatRows } from './chat-rows'

/** `keys`: wo die Zeilen beginnen, aufsteigend. Eine Karte steht nach der letzten Zeile, die vor ihrer Stelle beginnt. */
export function pagesIn(keys: readonly number[], pages: RemoteHistory['pages']): Map<number, RemotePageRow[]> {
  const after = new Map<number, RemotePageRow[]>()
  for (const { at, page } of pages ?? []) {
    const key = keys.findLast((start) => start < at) ?? keys[0]
    if (key !== undefined) after.set(key, [...(after.get(key) ?? []), page])
  }
  return after
}

/**
 * Was sich vom Ende eines Auftrags aus öffnen lässt: `under` steht in der Reihe unter seiner abschließenden Antwort,
 * `loose` nach seiner letzten Zeile, wenn es keine Antwort gibt. Alles, was nur der Rechner zeigt, sagt schon seine Karte.
 */
export function marksIn(rows: ReturnType<typeof chatRows>, made: RemoteHistory['made']) {
  const under = new Map<number, RemotePageRow[]>()
  const loose = new Map<number, RemotePageRow[]>()
  for (const { at, pages } of made ?? []) {
    const readable = pages.filter(({ purpose }) => purpose === 'report')
    const end = rows.findLastIndex(({ key }) => key < at)
    const last = rows[end]
    if (!last || !readable.length) continue
    const asked = rows.slice(0, end + 1).findLastIndex((row) => row.kind === 'message' && row.entry.role === 'user')
    const answer = rows.slice(asked + 1, end + 1).findLast((row) => row.kind === 'message' && row.closes)
    if (answer) under.set(answer.key, readable)
    else loose.set(last.key, readable)
  }
  return { under, loose }
}
