/**
 * Wo im Verlauf die Karten der Berichte stehen (remote-control/143): dort, wo der Agent sie anlegte. Eine neue Fassung
 * ändert die Karte, nicht ihren Platz.
 */
import type { PromptTextOf } from '../../shared/prompts/text-of'
import type { RemoteHistory } from '../../shared/remote'
import { chatHistory } from '../../shared/remote/chat-history'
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
  const turns = entry.conversation.history
  const lengthOf = (some: readonly Turn[]) =>
    chatHistory({ entry: { cwd: entry.cwd, conversation: { history: some } } }, text).length

  function placeOf(createdAt: number): number {
    const later = turns.findIndex((turn) => (beganAt(turn) ?? 0) > createdAt)
    const index = (later < 0 ? turns.length : later) - 1
    const turn = turns[index]
    if (!turn) return 0
    const { observed = {} } = turn
    const after = turn.events.findIndex(({ sequence }) => (observed[sequence] ?? 0) > createdAt)
    const until = after < 0 ? turn : { ...turn, events: turn.events.slice(0, after) }
    return lengthOf(turns.slice(0, index)) + lengthOf([until])
  }

  const end = history.from + history.entries.length
  const placed = pages
    .map(({ createdAt, page }) => ({ at: (history.own ?? 0) + placeOf(createdAt), page }))
    .filter(({ at }) => at > history.from && at <= end)
    .sort((one, other) => one.at - other.at)
  return placed.length ? { ...history, pages: placed } : history
}
