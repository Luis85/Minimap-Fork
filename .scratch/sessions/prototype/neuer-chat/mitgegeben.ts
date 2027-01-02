/** Was an einem Chat hängt, für die Reihe über dem Feld: jede Sache einmal, auch wenn sie auf zwei Wegen hineinkam. */
import { hitKinds, type HitKind } from './projekt'
import type { texts } from './texte'
import type { Row } from './Verlauf.vue'

/** Die Knöpfe der Reihe: was sich änderte, was verknüpft ist, welche Zweige es gibt und wie voll der Kontext ist. */
export type Part = HitKind | 'changes' | 'branches' | 'context'
export interface Inside {
  files: string[]
  /** „Ticket #01 …“, „Dokument …“. */
  items: string[]
  changes: string[]
  branches: { id: string; name: string }[]
  /** Karten aus dem Verlauf; ein Klick führt zu ihnen. */
  cards: { part: 'decisions' | 'prototypes'; id: string; name: string }[]
}
type Words = (typeof texts)['de']
export const nothing: Inside = { files: [], items: [], changes: [], branches: [], cards: [] }

const cardOf = (words: Words) => (row: Row): Inside['cards'] => {
  if (row.kind === 'decision') return [{ part: 'decisions', id: row.id, name: `${row.title} · ${words.card.decision[row.state]}` }]
  if (row.kind === 'prototype') return [{ part: 'prototypes', id: row.id, name: `${row.title}, ${words.card.version(row.version)} · ${words.card.prototype[row.state]}` }]
  return []
}
export function insideOf(rows: readonly Row[], words: Words, more: { released: string[] } & Pick<Inside, 'changes' | 'branches'>): Inside {
  const given = rows.flatMap((one) => (one.kind === 'own' && one.carried ? [one.carried] : []))
  const named = [...new Set(given.flatMap(({ items = [] }) => items))]
  const assigned = [...new Set(given.flatMap(({ ticket }) => (ticket ? [`${words.find.one.tickets} #${ticket}`] : [])))]
  const items = [...assigned.filter((ticket) => !named.some((one) => one.startsWith(ticket))), ...named]
  const kept = (name: string) => !more.released.includes(name)
  return { files: [...new Set(given.flatMap(({ files }) => files))].filter(kept), items: items.filter((one) => !more.released.some((name) => one.endsWith(name))), changes: more.changes, branches: more.branches, cards: rows.flatMap(cardOf(words)) }
}
export const branchesIn = ({ branches }: Inside): Inside['branches'] => branches
/** Die Namen einer Art; das Wort davor sagt schon die Überschrift. */
export function itemsOf({ files, items, changes, branches, cards }: Inside, part: Part, words: Words): string[] {
  if (part === 'context') return []
  if (part === 'files') return files
  if (part === 'changes') return changes
  if (part === 'branches') return branches.map(({ name }) => name)
  const word = `${words.find.one[part]} `
  return [...cards.filter((one) => one.part === part).map(({ name }) => name), ...items.filter((one) => one.startsWith(word)).map((one) => one.slice(word.length))]
}
export function countsOf(inside: Inside, words: Words): { part: Part; count: number }[] {
  return (['decisions', 'prototypes', 'changes', ...hitKinds.filter((kind) => kind !== 'decisions' && kind !== 'prototypes'), 'branches'] as const).map((part) => ({ part, count: itemsOf(inside, part, words).length })).filter(({ count }) => count)
}
