/**
 * Vergleicht zwei Stände desselben Chats nach ihrem Inhalt (remote-control/375). Zahlen reichen nicht: Zwei Stände mit
 * gleich vielen Runden können Verschiedenes enthalten, und was hier nicht auffällt, ginge beim Übernehmen verloren.
 */
import { isDeepStrictEqual } from 'node:util'
import type { NativeEntry } from '../../ports/native-history'

type Turn = NativeEntry['conversation']['history'][number]
type Piece = { runId: string; text: string } | { event: Turn['events'][number] }

/** Die Ereignisse einer Runde; aufeinanderfolgender Text ist ein Stück, gleich in wie vielen Teilen er gesichert ist. */
function piecesOf({ events }: Turn): Piece[] {
  const pieces: Piece[] = []
  for (const event of events) {
    const last = pieces.at(-1)
    if (event.kind !== 'text-delta') pieces.push({ event })
    else if (last && 'text' in last && last.runId === event.runId) last.text += event.text
    else pieces.push({ runId: event.runId, text: event.text })
  }
  return pieces
}
const isGrown = (longer: Piece | undefined, shorter: Piece): boolean =>
  !!longer && 'text' in longer && 'text' in shorter
    ? longer.runId === shorter.runId && longer.text.startsWith(shorter.text)
    : isDeepStrictEqual(longer, shorter)

/** Dieselbe Runde, bei der letzten auch eine, die danach weiterlief. */
function isTurnIn(longer: Turn | undefined, shorter: Turn, isLast: boolean): boolean {
  if (longer?.commandId !== shorter.commandId || longer.prompt !== shorter.prompt) return false
  const [all, before] = [piecesOf(longer), piecesOf(shorter)]
  if (!isLast) return isDeepStrictEqual(all, before)
  const end = before.length - 1
  return before.every((piece, index) =>
    index < end ? isDeepStrictEqual(all[index], piece) : isGrown(all[index], piece)
  )
}

/** Steht der ganze Verlauf von `shorter` auch in `longer`, vielleicht mit mehr dahinter? */
export function continues(longer: NativeEntry, shorter: NativeEntry): boolean {
  const [all, before] = [longer.conversation, shorter.conversation]
  if (all.snapshot.sequence < before.snapshot.sequence) return false
  const last = before.history.length - 1
  return before.history.every((turn, index) => isTurnIn(all.history[index], turn, index === last))
}

/** Wie es in der Datei stünde: ohne Felder, die nur `undefined` sind. */
const stored = (value: unknown): unknown => JSON.parse(JSON.stringify(value))
const isEqual = (one: unknown, other: unknown): boolean => isDeepStrictEqual(stored(one), stored(other))

/** Alles außer Verlauf, Stand des Laufs und letzter Aktivität: Name, Ordner, Entwurf, Rechte, Post und so weiter. */
function detailsOf({ conversation: _conversation, lastActivity: _activity, ...details }: NativeEntry) {
  return details
}
export const hasSameDetails = (one: NativeEntry, other: NativeEntry): boolean =>
  isEqual(detailsOf(one), detailsOf(other))

/** Derselbe Chat in allem, was gesichert wird, gleich in wie vielen Teilen sein Text liegt. */
export function isSameChat(one: NativeEntry, other: NativeEntry): boolean {
  if (!continues(one, other) || !continues(other, one) || !hasSameDetails(one, other)) return false
  const restOf = ({ conversation, lastActivity }: NativeEntry) => [
    lastActivity,
    conversation.snapshot,
    conversation.history.map(({ events: _events, ...turn }) => turn)
  ]
  return isEqual(restOf(one), restOf(other))
}
