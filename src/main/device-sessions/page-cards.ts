/**
 * Wo im Verlauf die Karten der Berichte stehen (remote-control/143): dort, wo der Agent sie anlegte. Eine neue Fassung
 * ändert die Karte, nicht ihren Platz. Am Ende jedes Auftrags, der eine Seite anlegte oder änderte, steht sie noch
 * einmal klein (remote-control/254).
 */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteHistory } from '../../shared/remote'
import { chatHistory } from '../../shared/remote/chat-history'
import type { RemotePageRow } from '../../shared/remote/page-row'
import type { ChatPage } from './pages'
import type { NativeItem } from './sources'

type Turn = NativeItem['entry']['conversation']['history'][number]

/** Wann der Auftrag begann; ein alter hat keine Zeiten mehr. */
const beganAt = ({ observed = {} }: Turn): number | undefined => {
  const times = Object.values(observed)
  return times.length ? Math.min(...times) : undefined
}

/** `history` ist eine Seite aus `treePage` desselben Chats; `own` nennt, wo nach dem Geerbten sein eigener Teil beginnt. */
export function withPages(
  history: RemoteHistory,
  { entry }: Pick<NativeItem, 'entry'>,
  pages: readonly ChatPage[],
  text: PromptTextOf
): RemoteHistory {
  if (!pages.length) return history
  const { history: turns, snapshot } = entry.conversation
  const lengthOf = (some: readonly Turn[]) =>
    chatHistory({ entry: { cwd: entry.cwd, conversation: { history: some } } }, text).length
  const from = history.own ?? 0
  const end = history.from + history.entries.length
  const shown = ({ at }: { at: number }): boolean => at > history.from && at <= end

  /** Der Auftrag, der zu dieser Zeit lief oder zuletzt gelaufen war. */
  function turnAt(time: number): number {
    const later = turns.findIndex((turn) => (beganAt(turn) ?? 0) > time)
    return (later < 0 ? turns.length : later) - 1
  }
  function placeOf(createdAt: number): number {
    const index = turnAt(createdAt)
    const turn = turns[index]
    if (!turn) return 0
    const { observed = {} } = turn
    const after = turn.events.findIndex(({ sequence }) => (observed[sequence] ?? 0) > createdAt)
    const until = after < 0 ? turn : { ...turn, events: turn.events.slice(0, after) }
    return lengthOf(turns.slice(0, index)) + lengthOf([until])
  }
  const placed = pages
    .map(({ createdAt, page }) => ({ at: from + placeOf(createdAt), page }))
    .filter(shown)
    .sort((one, other) => one.at - other.at)

  /** Solange ein Auftrag läuft, hat er noch kein Ende. */
  const ended = snapshot.phase === 'active' ? turns.length - 1 : turns.length
  const byTurn = new Map<number, Set<RemotePageRow>>()
  for (const { savedAt, page } of pages)
    for (const index of savedAt.map(turnAt))
      if (index >= 0 && index < ended) byTurn.set(index, (byTurn.get(index) ?? new Set()).add(page))
  const made = [...byTurn]
    .map(([index, rows]) => ({ at: from + lengthOf(turns.slice(0, index + 1)), pages: [...rows] }))
    .filter(shown)
    .sort((one, other) => one.at - other.at)
  return { ...history, ...(placed.length && { pages: placed }), ...(made.length && { made }) }
}
