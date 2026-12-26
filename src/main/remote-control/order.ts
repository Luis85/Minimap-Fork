/**
 * Die eigene Reihenfolge der Chats (remote-control/210). Jede Session bekommt ihren Platz, wenn sie zum ersten Mal in
 * der Liste steht, ganz oben; danach bewegt sie nur der Nutzer. An den Sessions ändert sich nichts: Es geht auch, wo das
 * Handy nur liest.
 */
import type { RemoteAction, RemoteReceipt } from '../../shared/remote'
import { identityOf } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import type { ChatOrder } from '../ports/chat-order'
import type { Disposable } from '../ports/disposable'

/** So viele Plätze merkt er sich; darüber vergisst er die untersten von Sessions, die es gerade nicht gibt. */
const MOST = 2_000

function trimmed(order: readonly string[], present: ReadonlySet<string>): string[] {
  const over = order.length - MOST
  if (over <= 0) return [...order]
  const gone = new Set(order.filter((id) => !present.has(id)).slice(-over))
  return order.filter((id) => !gone.has(id))
}

export function remoteOrder(
  store: ChatOrder,
  sessionOf: (id: string) => Session | undefined,
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
) {
  const listeners = new Set<() => void>()
  return {
    /** Der Platz jeder Session; `sessions`: alle der Liste, die neuesten zuerst. Eine unbekannte kommt nach oben. */
    placesOf(sessions: readonly Session[]): (session: Session) => number | undefined {
      const present = new Set(sessions.map(identityOf))
      const known = store.list()
      const fresh = [...present].filter((id) => !known.includes(id))
      const order = [...fresh, ...known]
      if (fresh.length) store.save(trimmed(order, present))
      const places = new Map(order.map((id, at) => [id, at]))
      return (session) => places.get(identityOf(session))
    },
    /** Stellt eine Session direkt vor oder hinter eine andere; ihre Zweige stehen ohnehin unter ihr. */
    move({ id, beside, side }: Extract<RemoteAction, { decision: 'move' }>, authorized: () => boolean): RemoteReceipt {
      const [moved, other] = [sessionOf(id), sessionOf(beside)]
      if (!moved || !other || !current() || !authorized()) return { reason: 'gone' }
      const [own, next] = [identityOf(moved), identityOf(other)]
      const rest = store.list().filter((known) => known !== own)
      const at = rest.indexOf(next)
      if (at < 0 || own === next) return { reason: 'changed' }
      if (!store.save(rest.toSpliced(side === 'before' ? at : at + 1, 0, own))) return { reason: 'failed' }
      listeners.forEach((listener) => listener())
      return { value: true }
    },
    /** Die anderen Geräte laden ihre Liste neu. */
    onChanged(listener: () => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    }
  }
}
