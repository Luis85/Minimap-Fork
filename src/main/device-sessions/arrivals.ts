/**
 * Welche Nachrichten schon im Verlauf eines Chats stehen, nach der Kennung ihres Auftrags (remote-control/207). Daran
 * erkennt das Handy die eigene, während die Antwort auf das Senden noch aussteht, und zeigt sie nicht doppelt.
 */
import type { RemoteHistory } from '../../shared/remote'
import type { NativeItem } from './sources'

/** So viele zurück; das Handy fragt nur nach der letzten. */
const RECENT = 20

type Turn = NativeItem['entry']['conversation']['history'][number]

/** Die letzten Aufträge im Verlauf, auch einer, dessen Beginn der Anbieter noch nicht gemeldet hat. */
export const arrivedIn = ({ entry }: NativeItem): string[] =>
  entry.conversation.history.slice(-RECENT).map(({ commandId }) => commandId)

export function remoteArrivals() {
  /** Eine nachgereichte Nachricht trägt im Verlauf keine Kennung: Sie ist die nächste nach `from` in ihrem Auftrag. */
  const steered = new WeakMap<NativeItem, { request: string; turn: Turn; from: number }>()
  /** Das letzte Nachreichen je Chat: Zwei Geräte zugleich überholten sich sonst beim Anbieter. */
  const underway = new WeakMap<NativeItem, Promise<unknown>>()
  function steeredIn(item: NativeItem): string[] {
    const last = steered.get(item)
    return last?.turn.events.slice(last.from).some(({ kind }) => kind === 'steered') ? [last.request] : []
  }
  async function handOver<T extends object>(item: NativeItem, request: string, steer: () => Promise<T>): Promise<T> {
    const turn = item.entry.conversation.history.at(-1)
    if (turn) steered.set(item, { request, turn, from: turn.events.length })
    const result = await steer()
    if ('reason' in result && result.reason !== 'unclear') steered.delete(item)
    return result
  }
  return {
    /** Das Ende des Verlaufs, dazu die Kennung der nachgereichten Nachricht. */
    on: (item: NativeItem, page: RemoteHistory): RemoteHistory => ({
      ...page,
      arrived: [...(page.arrived ?? []), ...steeredIn(item)]
    }),
    /** Ob der Agent den Auftrag dieser Kennung sicher hat; noch einmal geschickt, geht er nicht noch einmal ab. */
    has(item: NativeItem, request: string): boolean {
      const turn = item.entry.conversation.history.find(({ commandId }) => commandId === request)
      return !!turn?.events.some(({ kind }) => kind === 'started') || steeredIn(item).includes(request)
    },
    /** Reicht eine Nachricht nach der anderen nach und merkt sich, wo im Verlauf sie erscheint. */
    async steer<T extends object>(item: NativeItem, request: string, steer: () => Promise<T>): Promise<T> {
      const before = underway.get(item) ?? Promise.resolve()
      const work = before.then(() => handOver(item, request, steer))
      underway.set(
        item,
        work.catch(() => {})
      )
      return work
    }
  }
}
