/**
 * Löscht den Text wartender und verfallener Nachrichten, sobald ihr Chat gelöscht oder ihr Gerät entfernt ist
 * (remote-control/157). Unabhängig von der Freigabe: Beides geht auch, wenn sie aus ist.
 */
import type { Disposable } from '../ports/disposable'
import type { NativeSessions } from '../sessions'
import type { RemoteSources } from './sources'

export function forgetMessages(
  sessions: { exists: NativeSessions['exists']; overview: Pick<NativeSessions['overview'], 'onChanged'> },
  { heldMessages, devices, serving }: Pick<RemoteSources, 'heldMessages' | 'devices' | 'serving'>
): Disposable {
  // App und Server haben je einen eigenen Bestand; ein Gerät steht nur in einem.
  const stocks = [devices, serving?.devices].filter((stock) => stock !== undefined)
  const isGone = (device: string | undefined): boolean =>
    device !== undefined && stocks.length > 0 && stocks.every((stock) => stock.isGone(device))
  function sweep(): void {
    for (const session of heldMessages.sessions()) {
      const all = heldMessages.of(session)
      const left = sessions.exists(session) ? all.filter(({ device }) => !isGone(device)) : []
      if (left.length < all.length) heldMessages.save(session, left)
    }
  }
  const stops = [...stocks.map((stock) => stock.onChange(sweep)), () => changes.dispose()]
  const changes = sessions.overview.onChanged(sweep)
  return { dispose: () => stops.forEach((stop) => stop()) }
}
