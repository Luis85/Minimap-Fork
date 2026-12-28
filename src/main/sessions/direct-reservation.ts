/** Eine Ordnerbelegung wechselt ohne Freigabe vom Dialog über den vorbereiteten Befehl zur PTY. */
import type { Disposable } from '../ports/disposable'

export function directReservation(allowed: () => boolean) {
  type Holder = Disposable & { borrowed?: boolean }
  let pending: Holder | undefined
  let active: Holder | undefined
  let running = false
  return {
    canShare: () => running,
    hold(lease: Holder) {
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
      active = lease
      return {
        dispose() {
          if (!active) return
          active = undefined
          running = false
          lease.dispose()
        }
      }
    },
    started(live: boolean) {
      // Beim Workflow übernimmt ab jetzt die gelistete Session. Der Schritt selbst
      // hält seine eigene Belegung bis zum Ende (ADR 0024).
      if (live && active?.borrowed) {
        active.dispose()
        active = undefined
      }
      running = !!active && live
    }
  }
}
