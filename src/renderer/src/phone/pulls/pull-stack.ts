/**
 * „Nach Aufbau“ (remote-control/319): Wer in den Branch eines anderen offenen Pull Requests geht, steht unter ihm. Rechnet
 * nur aus Quell- und Ziel-Branch; die eigene Ordnung bleibt davon unberührt.
 */
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { TreeRow } from '../tree-list'
import { placed } from './pull-order'

/** Alle unter einem Branch, zu dem es hier keinen offenen Pull Request gibt; ohne `base` ist ihr Ziel unbekannt. */
export interface StackGroup {
  base: string | undefined
  lines: TreeRow<RemotePull>[]
}

/** Je Pull Request der, in dessen Branch er geht. */
export function pullsBelow(rows: readonly RemotePull[]): ReadonlyMap<string, RemotePull> {
  const branchOf = (project: string, branch: string): string => JSON.stringify([project, branch])
  const sources = new Map<string, RemotePull>()
  for (const pull of rows) {
    const key = pull.branch === undefined ? undefined : branchOf(pull.project, pull.branch)
    if (key !== undefined && !sources.has(key)) sources.set(key, pull)
  }
  const below = new Map<string, RemotePull>()
  for (const pull of rows) {
    const under = pull.base === undefined ? undefined : sources.get(branchOf(pull.project, pull.base))
    // Gehen welche im Kreis ineinander, steht der letzte von ihnen oben: Sonst fehlten alle.
    if (under && !reaches(below, under, pull.id)) below.set(pull.id, under)
  }
  return below
}

/** Ob man von `from` aus nach unten zu `id` kommt. `below` ist immer ohne Kreis. */
function reaches(below: ReadonlyMap<string, RemotePull>, from: RemotePull, id: string): boolean {
  let at: RemotePull | undefined = from
  while (at && at.id !== id) at = below.get(at.id)
  return !!at
}

/** Dieselben Zeilen, eingeordnet nach ihrem Aufbau statt nach der eigenen Ordnung. */
export function stacked(rows: readonly RemotePull[]): RemotePull[] {
  const below = pullsBelow(rows)
  return rows.map((pull) => placed(pull, { under: below.get(pull.id)?.id, place: undefined }))
}

/** Die Zeilen des Baums nach dem Ziel der obersten, in der Folge der Liste. */
export function stackGroups(lines: readonly TreeRow<RemotePull>[]): StackGroup[] {
  const groups = new Map<string | undefined, TreeRow<RemotePull>[]>()
  let group: TreeRow<RemotePull>[] = []
  for (const line of lines) {
    if (line.depth === 0) {
      group = groups.get(line.item.base) ?? []
      groups.set(line.item.base, group)
    }
    group.push(line)
  }
  return [...groups].map(([base, found]) => ({ base, lines: found }))
}
