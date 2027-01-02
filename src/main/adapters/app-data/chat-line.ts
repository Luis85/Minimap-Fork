/**
 * Das Ende eines Chats (remote-control/375): Zeile für Zeile, was seit der ganzen Datei dazukam, fortlaufend nummeriert.
 * Eine Zeile entsteht aus dem Vergleich mit dem zuletzt Gesicherten, nicht aus dem Anlass. So kann keine Stelle eine Art
 * von Änderung vergessen: Titel, Archiv, Post, Rechte, eine zurückgenommene Nachricht und neue Ereignisse gehen
 * denselben Weg.
 */
import * as v from 'valibot'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import type { NativeEntry } from '../../ports/native-history'

type Turn = NativeEntry['conversation']['history'][number]
type Event = Turn['events'][number]

const line = v.strictObject({
  n: v.pipe(v.number(), v.safeInteger(), v.minValue(1)),
  /** Felder des Eintrags mit neuem Inhalt. */
  fields: v.optional(v.record(v.string(), v.unknown())),
  /** Felder, die es nicht mehr gibt. */
  without: v.optional(v.array(v.string())),
  snapshot: v.optional(v.looseObject({ sessionId: v.string() })),
  turns: v.optional(
    v.array(
      v.strictObject({
        id: v.string(),
        /** Ihre Angaben ohne die Ereignisse, sobald sich eine ändert. */
        own: v.optional(v.looseObject({ commandId: v.string() })),
        /** Neue Ereignisse; mit `anew` ersetzen sie alle bisherigen. */
        events: v.optional(v.array(v.unknown())),
        anew: v.optional(v.literal(true))
      })
    )
  ),
  /** Die Runden in ihrer Reihenfolge, wenn sie nicht nur hinten dazukamen: Eine fehlende ist zurückgenommen. */
  order: v.optional(v.array(v.string()))
})
type Line = v.InferOutput<typeof line>
const headLine = v.strictObject({ format: v.literal(1), id: v.string() })

/** Der Chat, wie er in der Datei steht: Angaben, die nur ein lebender Lauf kennt, gehören nicht hinein. */
export function storedSnapshot(snapshot: NativeSnapshot): NativeSnapshot {
  if (snapshot.phase !== 'active') return snapshot
  return { ...snapshot, pending: snapshot.pending.map(({ files: _files, ...request }) => request) }
}

/** Die Zeile und die ganze Datei enthalten dieselben Angaben, ohne den flüchtigen Hinweis zum Versand. */
export const storedFields = ({ events: _events, contextOmitted: _omitted, ...own }: Turn) => own
interface KnownTurn {
  own: Omit<Turn, 'events'>
  /** Darin die Objekte als Text, etwa die gemessenen Zeiten; die meisten Runden haben keine. */
  nested: string
  events: number
  last: Event | undefined
}
/** Was von einem Chat schon gesichert ist, klein genug, um es zu behalten. */
export interface Known {
  fields: ReadonlyMap<string, string>
  snapshot: string
  turns: ReadonlyMap<string, KnownTurn>
}

export function knownOf(entry: NativeEntry): Known {
  const {
    conversation,
    commandReceipts: _receipts,
    disputedReceipts: _disputes,
    receiptsMissing: _missing,
    ...rest
  } = entry
  const { history } = conversation
  const fields = Object.entries(rest).flatMap(([key, value]) =>
    value === undefined ? [] : [[key, JSON.stringify(value)] as const]
  )
  const turns = history.map((turn): [string, KnownTurn] => {
    const own = storedFields(turn)
    const objects = Object.entries(own).filter(([, value]) => typeof value === 'object')
    const nested = objects.length ? JSON.stringify(objects) : ''
    return [turn.commandId, { own, nested, events: turn.events.length, last: turn.events.at(-1) }]
  })
  return {
    fields: new Map(fields),
    snapshot: JSON.stringify(storedSnapshot(conversation.snapshot)),
    turns: new Map(turns)
  }
}

function isSameOwn(now: KnownTurn, before: KnownTurn): boolean {
  if (now.nested !== before.nested) return false
  const keys = Object.keys(now.own) as (keyof typeof now.own)[]
  // Ein Objekt kann sich an Ort und Stelle geändert haben; es steht oben als Text.
  const isSame = (key: (typeof keys)[number]): boolean =>
    typeof now.own[key] === 'object' ? key in before.own : now.own[key] === before.own[key]
  return keys.length === Object.keys(before.own).length && keys.every(isSame)
}
function turnChange(turn: Turn, now: KnownTurn, before: KnownTurn | undefined): NonNullable<Line['turns']> {
  const id = turn.commandId
  if (!before) return [{ id, own: now.own, events: turn.events }]
  const own = isSameOwn(now, before) ? {} : { own: now.own }
  const isLonger = now.events >= before.events && turn.events[before.events - 1] === before.last
  if (!isLonger) return [{ id, ...own, events: turn.events, anew: true }]
  const events = turn.events.slice(before.events)
  return 'own' in own || events.length ? [{ id, ...own, ...(events.length ? { events } : {}) }] : []
}

/** Der Unterschied zum Gesicherten als eine Zeile; `undefined`, wenn es keinen gibt. */
export function changeOf(entry: NativeEntry, now: Known, before: Known, n: number): string | undefined {
  const { history } = entry.conversation
  const changed = [...now.fields].filter(([key, text]) => before.fields.get(key) !== text)
  const without = [...before.fields.keys()].filter((key) => !now.fields.has(key))
  const turns = history.flatMap((turn) =>
    turnChange(turn, now.turns.get(turn.commandId)!, before.turns.get(turn.commandId))
  )
  const order = [...now.turns.keys()]
  const isMoved = [...before.turns.keys()].some((id, index) => order[index] !== id)
  const parts = [
    changed.length ? `"fields":{${changed.map(([key, text]) => `${JSON.stringify(key)}:${text}`).join(',')}}` : '',
    without.length ? `"without":${JSON.stringify(without)}` : '',
    now.snapshot === before.snapshot ? '' : `"snapshot":${now.snapshot}`,
    turns.length ? `"turns":${JSON.stringify(turns)}` : '',
    isMoved ? `"order":${JSON.stringify(order)}` : ''
  ].filter(Boolean)
  return parts.length ? `{"n":${n},${parts.join(',')}}\n` : undefined
}
export const headOfEnd = (id: string): string => `${JSON.stringify({ format: 1, id })}\n`

export interface ReadEnd {
  lines: Line[]
  /** So viel Text davon ist heil: bis hinter die letzte abgeschlossene Zeile. */
  length: number
  /** Dahinter steht eine halbe Zeile, deren Sicherung nie bestätigt wurde. */
  isTorn: boolean
  /** Eine abgeschlossene Zeile ist nicht zu lesen. */
  isBroken: boolean
  /** Eine neuere Fassung schrieb etwas, das diese nicht kennt. */
  isNewer: boolean
}
const newer = v.object({ format: v.pipe(v.number(), v.minValue(2)) })

export function readEnd(text: string, id: string): ReadEnd {
  const length = text.lastIndexOf('\n') + 1
  const end: ReadEnd = { lines: [], length, isTorn: length < text.length, isBroken: false, isNewer: false }
  const [head, ...rows] = text.slice(0, length).split('\n').slice(0, -1).map(parsed)
  if (v.is(newer, head)) return { ...end, isNewer: true }
  if (!v.is(headLine, head) || head.id !== id) return { ...end, isBroken: true }
  for (const row of rows) {
    if (v.is(line, row)) end.lines.push(row)
    // Eine Zeile mit Nummer, die sonst nicht passt, ist eine Art, die erst eine spätere Fassung kennt.
    else if (v.is(v.looseObject({ n: v.number() }), row)) end.isNewer = true
    else end.isBroken = true
  }
  return end
}
function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Ein Chat, wie er frisch aus der Datei kommt, vor seiner Prüfung. */
export interface Raw extends Record<string, unknown> {
  conversation: { snapshot: { sessionId: string }; history: RawTurn[] }
}
type RawTurn = Record<string, unknown> & { commandId: string; events: unknown[] }

type RawTurns = Map<string, RawTurn>

function addTurns(turns: RawTurns, added: NonNullable<Line['turns']>): void {
  for (const { id, own, events = [], anew } of added) {
    const before = turns.get(id)
    const all = anew || !before ? [] : before.events
    // An Ort und Stelle: Nach einem langen Lauf sind es Zehntausende Zeilen, und eine Kopie je Zeile dauerte Sekunden.
    for (const event of events) all.push(event)
    turns.set(id, { ...(own ?? before ?? { commandId: id }), events: all } as RawTurn)
  }
}
/** Nur die genannten Runden, in dieser Reihenfolge. */
const inOrder = (turns: RawTurns, order: readonly string[]): RawTurns =>
  new Map(order.flatMap((id) => (turns.has(id) ? [[id, turns.get(id)!] as const] : [])))

/** Trägt die Zeilen in der Reihenfolge ihrer Nummern ein. Ändert `entry`. */
export function apply(entry: Raw, lines: readonly Line[]): void {
  const { conversation } = entry
  let turns: RawTurns = new Map(conversation.history.map((turn) => [turn.commandId, turn]))
  for (const { fields, without = [], snapshot, turns: added = [], order } of lines) {
    Object.assign(entry, fields)
    for (const key of without) delete entry[key]
    if (snapshot) conversation.snapshot = snapshot
    addTurns(turns, added)
    if (order) turns = inOrder(turns, order)
  }
  conversation.history = [...turns.values()]
}
