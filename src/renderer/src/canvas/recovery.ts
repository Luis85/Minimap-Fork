/**
 * Die eigenen Felder vor einem Konflikt. Eine weitere Kollision ersetzt nur die betroffenen Felder.
 * Vorübergehende Dateifehler und eine fehlende Karte nehmen dem Nutzer die Rückholung nicht weg.
 */
import type { MergeConflict } from '../../../shared/canvas/merge'
import type { CanvasDoc } from '../../../shared/canvas/model'
import type { CanvasNotice } from './notice'

export type Recovery = Extract<CanvasNotice, { kind: 'overwritten' }>

const key = ({ kind, id }: MergeConflict) => kind + ':' + id

/** Nur die genannten Werte übernehmen. Auch ein selbst entferntes Feld ist eine Änderung. */
function copyFields<T extends Record<string, unknown>>(into: T, from: T, fields: string[]): T {
  const values = new Map(Object.entries(into))
  for (const field of fields) {
    if (Object.hasOwn(from, field)) values.set(field, from[field])
    else values.delete(field)
  }
  return Object.fromEntries(values) as T
}

/** Ein verschwundener Eintrag bleibt nur in der Rückholfassung. Er kommt nie von selbst zurück in die Zeichnung. */
function copyEntries<T extends { id: string; [name: string]: unknown }>(
  into: T[],
  mine: T[],
  conflicts: MergeConflict[],
  retain: boolean
): T[] {
  // Wie beim Zusammenführen zählt nur das erste Vorkommen einer ID. Alle weiteren bleiben an ihrem Platz.
  const result = into.slice()
  const positions = new Map<string, number>()
  for (const [i, entry] of into.entries()) if (!positions.has(entry.id)) positions.set(entry.id, i)
  const pending = new Map(conflicts.map(({ id, fields }) => [id, fields]))
  for (const own of mine) {
    const fields = pending.get(own.id)
    if (!fields) continue
    pending.delete(own.id)
    const index = positions.get(own.id)
    if (index !== undefined) result[index] = copyFields(result[index]!, own, fields)
    else if (retain) result.push(own)
  }
  return result
}

function restore(into: CanvasDoc, { mine, conflicts }: Recovery, retain: boolean): CanvasDoc {
  const of = (type: 'node' | 'edge') => conflicts.filter(({ kind }) => kind === type)
  return {
    ...into,
    nodes: copyEntries(into.nodes, mine.nodes, of('node'), retain),
    edges: copyEntries(into.edges, mine.edges, of('edge'), retain)
  }
}

export function remember(previous: Recovery | undefined, mine: CanvasDoc, conflicts: MergeConflict[]): Recovery {
  if (!previous) return { kind: 'overwritten', conflicts, mine }
  const combined = new Map(conflicts.map((item) => [key(item), item]))
  const keep: MergeConflict[] = []
  for (const older of previous.conflicts) {
    const current = combined.get(key(older))
    const fields = older.fields.filter((field) => !current?.fields.includes(field))
    if (!fields.length) continue
    keep.push({ ...older, fields })
    combined.set(key(older), { ...older, fields: [...(current?.fields ?? []), ...fields] })
  }
  const own = restore(mine, { ...previous, conflicts: keep }, true)
  return { kind: 'overwritten', conflicts: [...combined.values()], mine: own }
}

/** Erst wenn die Karte oder Verbindung wieder da ist, lässt sich an ihr etwas zurückholen. */
function missing(doc: CanvasDoc, { conflicts }: Recovery): MergeConflict[] {
  const nodes = new Set(doc.nodes.map(({ id }) => id))
  const edges = new Set(doc.edges.map(({ id }) => id))
  return conflicts.filter(({ id, kind }) => !(kind === 'node' ? nodes : edges).has(id))
}

export function canRecover(doc: CanvasDoc, own: Recovery): boolean {
  return missing(doc, own).length < own.conflicts.length
}

export function recover(doc: CanvasDoc, own: Recovery): { doc: CanvasDoc; remaining?: Recovery } {
  const conflicts = missing(doc, own)
  if (conflicts.length === own.conflicts.length) return { doc, remaining: own }
  const next = restore(doc, own, false)
  return conflicts.length ? { doc: next, remaining: { ...own, conflicts } } : { doc: next }
}
