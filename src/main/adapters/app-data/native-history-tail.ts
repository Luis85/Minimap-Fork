/**
 * Das neue Ende im alten Bestand (remote-control/313): Bis zum Umzug (375) standen alle Chats in einer Datei, und eine
 * kleine daneben trug, was seit deren letzter Fassung dazukam. Diese App liest beide nur noch.
 *
 * Das Ende gilt nur zu dem Stand, auf den es folgt (`base`). Schrieb jemand die große Datei danach neu, zählt es nicht.
 */
import { createHash } from 'node:crypto'
import * as v from 'valibot'

const index = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const conversation = v.looseObject({
  snapshot: v.looseObject({ sessionId: v.string() }),
  history: v.array(v.unknown())
})
const row = v.looseObject({ conversation })
export type Row = v.InferOutput<typeof row>
const tailFile = v.strictObject({
  format: v.literal(1),
  base: v.string(),
  entries: v.array(v.strictObject({ from: index, entry: row }))
})
const wholeFile = v.looseObject({ entries: v.array(row) })

const idOf = (entry: Row): string => entry.conversation.snapshot.sessionId

/** Der Stand der großen Datei in einem Wort. Vom Verlauf genügt die Zahl der Runden: Ihre Ereignisse zählt der Stand der Session mit. */
export function markOf(entries: readonly Row[]): string {
  const hash = createHash('sha256')
  for (const entry of entries) {
    const { history, ...rest } = entry.conversation
    hash.update(JSON.stringify({ ...entry, conversation: { ...rest, history: history.length } })).update('\n')
  }
  return hash.digest('hex')
}

/** Warum ein Ende nicht zählt: beschädigt, oder es folgt auf einen anderen Stand der großen Datei. */
type TailRefusal = 'corrupt' | 'stale'

/** Der Inhalt der großen Datei mit dem Ende darin; `undefined`, wenn es keines gibt. */
export function withTail(whole: unknown, tail: unknown): { value: unknown } | { reason: TailRefusal } | undefined {
  // Nur prüfen, nicht umformen: Eine andere Reihenfolge der Felder wäre ein anderer Stand.
  if (tail === undefined) return undefined
  if (!v.is(tailFile, tail)) return { reason: 'corrupt' }
  if (tail.entries.length === 0) return undefined
  if (!v.is(wholeFile, whole)) return { reason: 'stale' }
  const { entries } = whole
  if (markOf(entries) !== tail.base) return { reason: 'stale' }
  const newer = new Map(tail.entries.map((one) => [idOf(one.entry), one]))
  const joined = ({ from, entry }: { from: number; entry: Row }, before: readonly unknown[] = []): Row => ({
    ...entry,
    conversation: { ...entry.conversation, history: [...before.slice(0, from), ...entry.conversation.history] }
  })
  const known = entries.map((entry) => {
    const next = newer.get(idOf(entry))
    newer.delete(idOf(entry))
    return next ? joined(next, entry.conversation.history) : entry
  })
  return { value: { ...whole, entries: [...known, ...[...newer.values()].map((one) => joined(one))] } }
}
