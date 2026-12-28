/** Die eigene Ordnung der Pull Requests (remote-control/317): `userData/pull-order.json`, je Projekt `under` und `order`. */
import * as v from 'valibot'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { PullOrder } from '../../ports/pull-order'
import type { OwnOrder } from '../../../shared/remote/own-order'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.fallback(v.record(v.string(), v.unknown()), {})
const ownOrder = v.fallback(
  v.object({
    under: v.fallback(v.record(v.string(), v.unknown()), {}),
    order: v.fallback(v.array(v.unknown()), [])
  }),
  { under: {}, order: [] }
)
const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''

function readOrder(content: unknown): OwnOrder {
  const { under, order } = v.parse(ownOrder, content)
  const parents = Object.entries(under).flatMap(([id, above]) => (isText(above) ? [[id, above] as const] : []))
  return { under: Object.fromEntries(parents), order: [...new Set(order.filter(isText))] }
}

export function jsonPullOrder(data: Pick<AppData, 'read' | 'setKey'>): PullOrder {
  const file = APP_FILES.pullOrder
  /** Nur dieser Prozess schreibt die Datei; gelesen wird sie einmal. */
  let kept: Map<string, OwnOrder> | undefined
  function known(): Map<string, OwnOrder> {
    if (kept) return kept
    const read = data.read(file)
    const found = new Map(
      Object.entries(v.parse(stored, contentOf(read))).map(([project, own]) => [project, readOrder(own)])
    )
    if (read.ok) kept = found
    return found
  }
  return {
    of: (project) => known().get(project) ?? { under: {}, order: [] },
    save(project, order) {
      const before = known()
      if (writeFailure(data.setKey(file, project, order))) return false
      kept = new Map(before).set(project, order)
      return true
    }
  }
}
