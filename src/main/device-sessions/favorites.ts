/** Favoriten vom Handy (remote-control/96). Sie ändern an der Session nichts: Es geht auch, wo das Handy nur liest. */
import type { RemoteAction, RemoteReceipt } from '../../shared/remote'
import { identityOf } from '../../shared/remote/rows'
import type { Session } from '../../shared/session'
import type { Disposable } from '../ports/disposable'
import type { SessionFavorites } from '../ports/session-favorites'

export function remoteFavorites(
  store: SessionFavorites,
  sessionOf: (id: string) => Session | undefined,
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
) {
  const listeners = new Set<() => void>()
  return {
    has: (session: Session): boolean => store.has(identityOf(session)),
    mark({ id, on }: Extract<RemoteAction, { decision: 'favorite' }>, authorized: () => boolean): RemoteReceipt {
      const session = sessionOf(id)
      if (!session || !current() || !authorized()) return { reason: 'gone' }
      if (!store.mark(identityOf(session), on)) return { reason: 'failed' }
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
