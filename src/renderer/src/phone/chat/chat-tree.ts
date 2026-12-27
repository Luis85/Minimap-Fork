/** Wo im Verlauf Zweige stehen und ab welcher Antwort sich abzweigen lässt (remote-control/70). */
import type { RemoteHistory, RemoteRow } from '../../../../shared/remote'

interface Branch {
  row: RemoteRow
  turn: string | undefined
}
type Turns = RemoteHistory['turns']

/** Das erste Auftragsende hinter der Zeile. Die Seiten des Verlaufs liefern die Enden aufsteigend. */
export function turnAt(turns: Turns, key: number): string | undefined {
  if (!turns) return undefined
  let low = 0
  let high = turns.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (turns[mid]!.at > key) high = mid
    else low = mid + 1
  }
  return turns[low]?.turn
}

/** Zweige ohne bekannte Stelle stehen am Ende. Die übrigen behalten je Auftrag ihre Reihenfolge. */
function groupedBranches(branches: readonly Branch[]) {
  const rest: RemoteRow[] = []
  const byTurn = new Map<string, RemoteRow[]>()
  for (const { turn, row } of branches) {
    if (turn === undefined) rest.push(row)
    else {
      const group = byTurn.get(turn)
      if (group) group.push(row)
      else byTurn.set(turn, [row])
    }
  }
  return { byTurn, rest }
}

/** Zeilen und Auftragsenden stehen in Verlaufsreihenfolge. Der Zeiger läuft nur für Aufträge mit Zweig vor. */
export function branchesIn(
  keys: readonly number[],
  turns: Turns,
  branches: readonly Branch[]
): { after: Map<number, RemoteRow[]>; rest: RemoteRow[] } {
  const after = new Map<number, RemoteRow[]>()
  const { byTurn, rest } = groupedBranches(branches)
  if (!byTurn.size) return { after, rest }
  let position = 0
  for (const { at, turn } of turns ?? []) {
    const found = byTurn.get(turn)
    if (!found) continue
    while (position < keys.length && keys[position]! < at) position++
    if (!position) continue
    const key = keys[position - 1]!
    const rows = after.get(key)
    if (rows) rows.push(...found)
    else after.set(key, [...found])
  }
  return { after, rest }
}
