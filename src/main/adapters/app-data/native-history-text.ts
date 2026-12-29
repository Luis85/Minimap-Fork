/**
 * Fertige Antworten in zwei Stücken statt in tausenden (remote-control/371): Ein Anbieter liefert Text wortweise, und
 * jedes Stück stand als eigenes Ereignis in der Datei, zuletzt vier von fünf. Zusammengefasst wird nur beim Schreiben
 * und nur in Runden, auf die schon eine weitere folgte; der Verlauf im Speicher bleibt, wie er ist.
 *
 * Es bleiben das erste und das letzte Stück: An der Nummer des ersten hängen Zeile und Zeit der Antwort, an der des
 * letzten, ob sie jemand schon ganz gesehen hat (`device-sessions/chat-reads.ts`).
 */
import { LONGEST_TEXT, type NativeEvent } from '../../../shared/sessions/native-session'
import type { NativeEntry } from '../../ports/native-history'

type Turn = NativeEntry['conversation']['history'][number]
type Text = Extract<NativeEvent, { kind: 'text-delta' }>

/**
 * Was aus den Ereignissen einer fertigen Runde wurde; jede Sicherung fragt nach allen. Nur die Ereignisse: Andere Angaben,
 * etwa die gemessenen Zeiten, kommen und gehen auch danach noch.
 */
const joined = new WeakMap<Turn, { count: number; events: NativeEvent[] }>()

function joinedEvents(events: readonly NativeEvent[]): NativeEvent[] {
  const kept: NativeEvent[] = []
  /** Was von der laufenden Antwort schon zusammensteht, und ihr jüngstes Stück. */
  let sum: Text | undefined
  let last: Text | undefined
  function close(): void {
    if (sum) kept.push(sum)
    if (last) kept.push(last)
    sum = last = undefined
  }
  function add(event: Text): void {
    if (last && sum && sum.text.length + last.text.length > LONGEST_TEXT) {
      kept.push(sum)
      sum = undefined
    }
    if (last) sum = sum ? { ...sum, text: sum.text + last.text } : last
    last = event
  }
  for (const event of events) {
    if (event.kind !== 'text-delta') {
      close()
      kept.push(event)
      continue
    }
    if (last && last.runId !== event.runId) close()
    add(event)
  }
  close()
  return kept
}

function joinedTurn(turn: Turn): Turn {
  const count = turn.events.length
  const before = joined.get(turn)
  const events = before?.count === count ? before.events : joinedEvents(turn.events)
  if (events !== before?.events) joined.set(turn, { count, events })
  return { ...turn, events }
}

/** Der Verlauf, wie er in die Datei kommt. Die letzte Runde bleibt Stück für Stück: Dort liest vielleicht noch jemand mit. */
export const joinedHistory = (history: readonly Turn[]): Turn[] =>
  history.map((turn, index) => (index < history.length - 1 ? joinedTurn(turn) : turn))
