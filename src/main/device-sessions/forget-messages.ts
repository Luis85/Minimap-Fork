/**
 * Löscht den Text wartender und verfallener Nachrichten, sobald ihr Chat gelöscht oder ihr Gerät entfernt ist
 * (remote-control/157). Unabhängig von der Freigabe: Beides geht auch, wenn sie aus ist.
 */
import type { Disposable } from '../ports/disposable'
import type { NativeSessions } from '../sessions'
import type { RemoteSources } from './sources'

export function forgetMessages(
  sessions: { exists: NativeSessions['exists']; overview: Pick<NativeSessions['overview'], 'onChanged'> },
  { heldMessages, devices }: Pick<RemoteSources, 'heldMessages' | 'devices'>
): Disposable {
  const isGone = (device: string | undefined): boolean => device !== undefined && !!devices?.isGone(device)
  function sweep(): void {
    for (const session of heldMessages.sessions()) {
      const all = heldMessages.of(session)
      const left = sessions.exists(session) ? all.filter(({ device }) => !isGone(device)) : []
      if (left.length < all.length) heldMessages.save(session, left)
    }
  }
  const stop = devices?.onChange(sweep)
  const changes = sessions.overview.onChanged(sweep)
  return {
    dispose() {
      stop?.()
      changes.dispose()
    }
  }
}
