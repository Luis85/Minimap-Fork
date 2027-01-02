/** Was ein Chat bisher bekam, für Zähler und „Im Chat“: jede Sache einmal, auch wenn sie auf zwei Wegen hineinkam. */
import { hitKinds, type HitKind } from './projekt'
import type { texts } from './texte'
import type { Row } from './Verlauf.vue'

export interface Inside {
  files: string[]
  /** „Ticket #01 …“, „Dokument …“. */
  items: string[]
}
export function insideOf(rows: readonly Row[], words: (typeof texts)['de']): Inside {
  const given = rows.flatMap((one) => (one.kind === 'own' && one.carried ? [one.carried] : []))
  const named = [...new Set(given.flatMap(({ items = [] }) => items))]
  const assigned = [...new Set(given.flatMap(({ ticket }) => (ticket ? [`${words.find.one.tickets} #${ticket}`] : [])))]
  return {
    files: [...new Set(given.flatMap(({ files }) => files))],
    items: [...assigned.filter((ticket) => !named.some((one) => one.startsWith(ticket))), ...named]
  }
}
/** Je Art, wie viele es sind; was fehlt, fehlt ganz. */
export function countsOf({ files, items }: Inside, words: (typeof texts)['de']): { kind: HitKind; count: number }[] {
  return hitKinds
    .map((kind) => ({ kind, count: kind === 'files' ? files.length : items.filter((one) => one.startsWith(`${words.find.one[kind]} `)).length }))
    .filter(({ count }) => count)
}
