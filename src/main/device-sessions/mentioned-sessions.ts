/** Angehängte Sessions im Verlauf fürs Handy (remote-control/246): unter der Kennung, die es kennt, statt ihrer ID. */
import type { SessionId } from '../../shared/brands'
import type { RemoteHistory } from '../../shared/remote'
import type { HistoryEntry } from '../../shared/session'

export function withSessions(
  history: RemoteHistory,
  idOf: (session: { id: SessionId }) => string | undefined
): RemoteHistory {
  const named = (entry: HistoryEntry): HistoryEntry => {
    if (entry.kind !== 'message' || !entry.mentions?.some(({ kind }) => kind === 'session')) return entry
    const mentions = entry.mentions.map((one) =>
      one.kind === 'session' ? { ...one, id: idOf({ id: one.id as SessionId }) } : one
    )
    return { ...entry, mentions }
  }
  return { ...history, entries: history.entries.map(named) }
}
