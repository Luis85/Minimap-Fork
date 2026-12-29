/**
 * Das neue Ende der Verläufe (remote-control/313): Alle Chats zusammen sind schnell viele Megabyte groß, und jede
 * Sicherung schrieb sie ganz, bei einer laufenden Antwort mehrmals je Sekunde. Zwischen zwei vollständigen Sicherungen
 * schreibt der Adapter darum nur, was seitdem dazukam: je geändertem Chat seinen Eintrag und die Runden ab `from`.
 * Verloren geht dadurch nichts, auch nicht bei einem harten Abbruch: Beim Lesen kommt das Ende wieder an seinen Platz.
 *
 * Das Ende gilt nur zu dem Stand, auf den es folgt (`base`). Schreibt jemand die große Datei neu, etwa eine ältere App,
 * die das Ende nicht kennt, oder bricht Minimap gleich danach ab, passt es nicht mehr und zählt nicht.
 */
import { createHash } from 'node:crypto'
import * as v from 'valibot'
import type { NativeEntry } from '../../ports/native-history'

const index = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const conversation = v.looseObject({
  snapshot: v.looseObject({ sessionId: v.string() }),
  history: v.array(v.unknown())
})
const row = v.looseObject({ conversation })
type Row = v.InferOutput<typeof row>
const tailFile = v.strictObject({
  format: v.literal(1),
  base: v.string(),
  entries: v.array(v.strictObject({ from: index, entry: row }))
})
const wholeFile = v.looseObject({ entries: v.array(row) })

/** Ein Eintrag, wie er in der Datei steht. */
export type StoredEntry = Omit<NativeEntry, 'ownerOptions' | 'allowedBy'>

const idOf = (entry: Row | StoredEntry): string => entry.conversation.snapshot.sessionId

/** Der Stand der großen Datei in einem Wort. Vom Verlauf genügt die Zahl der Runden: Ihre Ereignisse zählt der Stand der Session mit. */
function markOf(entries: readonly (Row | StoredEntry)[]): string {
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

/** So lange folgt höchstens Ende auf Ende, dann schreibt der Adapter wieder alles. */
const LONGEST_MS = 5 * 60_000
/** Mehr Runden hält das Ende nicht: Sonst wächst es selbst zur großen Datei. */
const MOST_TURNS = 40

/** Was seit der letzten vollständigen Sicherung dazukam. */
export function createTail(now: () => number = Date.now) {
  let base: { mark: string; at: number } | undefined
  /** Je Chat die erste Runde, die sich seitdem geändert haben kann. */
  let from = new Map<string, number>()
  const changed = new Set<string>()

  return {
    /** Die große Datei hat jetzt genau diesen Stand. */
    follows(entries: readonly (Row | StoredEntry)[]): void {
      base = { mark: markOf(entries), at: now() }
      // An die letzte Runde kommen noch Ereignisse; die davor sind fertig.
      from = new Map(entries.map((entry) => [idOf(entry), Math.max(0, entry.conversation.history.length - 1)]))
      changed.clear()
    },
    /** Der Stand der großen Datei ist unbekannt: Als Nächstes alles schreiben. */
    forget(): void {
      base = undefined
    },
    /** Der Inhalt der kleinen Datei, wenn sich nur diese Chats geändert haben; `undefined`: Es ist Zeit für alles. */
    of(entries: readonly StoredEntry[], ids: Iterable<string>): v.InferInput<typeof tailFile> | undefined {
      for (const id of ids) changed.add(id)
      if (!base || now() - base.at >= LONGEST_MS) return undefined
      let turns = 0
      const rows = entries.flatMap((entry) => {
        const id = idOf(entry)
        if (!changed.has(id)) return []
        const { history } = entry.conversation
        const first = Math.min(from.get(id) ?? 0, Math.max(0, history.length - 1))
        from.set(id, first)
        turns += history.length - first
        return [
          { from: first, entry: { ...entry, conversation: { ...entry.conversation, history: history.slice(first) } } }
        ]
      })
      return turns > MOST_TURNS ? undefined : { format: 1, base: base.mark, entries: rows }
    }
  }
}
