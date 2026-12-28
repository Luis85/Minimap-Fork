/** Eine Ordnerbelegung wechselt ohne Freigabe vom Dialog über den vorbereiteten Befehl zur PTY. */
import type { Disposable } from '../ports/disposable'

export function directReservation(allowed: () => boolean) {
  let pending: Disposable | undefined
  let running = false
  let transferred = false
  return {
    canShare: () => running,
    hold(lease: Disposable) {
      pending = lease
    },
    current: () => !!pending && allowed(),
    dispose() {
      pending?.dispose()
      pending = undefined
    },
    take() {
      const lease = pending
      if (!lease) return
      pending = undefined
      transferred = true
      return {
        dispose() {
          if (!transferred) return
          transferred = running = false
          lease.dispose()
        }
      }
    },
    started(live: boolean) {
      running = transferred && live
    }
  }
}
