/** Angehängte Sessions im Verlauf fürs Handy (remote-control/246), auch in einer Ansicht (291): unter der Kennung, die es kennt, statt ihrer ID. */
import type { SessionId } from '../../shared/brands'
import type { RemoteHistory } from '../../shared/remote'
import type { HistoryEntry } from '../../shared/session'

export function withSessions(
  history: RemoteHistory,
  idOf: (session: { id: SessionId }) => string | undefined
): RemoteHistory {
  type Sent = NonNullable<Extract<HistoryEntry, { kind: 'message' }>['mentions']>[number]
  function known(one: Sent): Sent {
    if (one.kind === 'session') return { ...one, id: idOf({ id: one.id as SessionId }) }
    const item = one.view?.item
    if (!one.view || item?.kind !== 'session') return one
    const { id: own, ...rest } = item
    const id = own === undefined ? undefined : idOf({ id: own as SessionId })
    return { ...one, view: { ...one.view, item: { ...rest, ...(id !== undefined && { id }) } } }
  }
  const named = (entry: HistoryEntry): HistoryEntry => {
    if (entry.kind !== 'message' || !entry.mentions) return entry
    return { ...entry, mentions: entry.mentions.map(known) }
  }
  return { ...history, entries: history.entries.map(named) }
}
