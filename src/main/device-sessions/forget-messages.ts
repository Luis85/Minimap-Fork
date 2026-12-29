/**
 * Löscht den Text wartender und verfallener Nachrichten, sobald ihr Gerät entfernt ist (remote-control/157). Unabhängig von
 * der Freigabe: Es geht auch, wenn sie aus ist. Mit einem gelöschten Chat gehen sie wie alles andere, was zu ihm gehört.
 */
import type { Disposable } from '../ports/disposable'
import type { RemoteSources } from './sources'

export function forgetMessages({ heldMessages, devices }: Pick<RemoteSources, 'heldMessages' | 'devices'>): Disposable {
  const isGone = (device: string | undefined): boolean => device !== undefined && !!devices?.isGone(device)
  function sweep(): void {
    for (const session of heldMessages.sessions()) {
      const all = heldMessages.of(session)
      const left = all.filter(({ device }) => !isGone(device))
      if (left.length < all.length) heldMessages.save(session, left)
    }
  }
  const stop = devices?.onChange(sweep)
  return { dispose: () => stop?.() }
}
