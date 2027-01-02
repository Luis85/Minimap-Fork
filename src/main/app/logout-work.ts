/** Der Mac entscheidet noch in before-quit. Die aufwendige Prüfung geschieht davor (E309). */
import type { CoreHeldReason } from '../../shared/agent-api/own-commands'
import type { CoreHeld } from '../quit'
import type { SessionRegister } from '../sessions'

/** Eine fehlende oder überholte Antwort ist niemals ein Nachweis, dass die App frei ist. */
export function logoutWork(held: CoreHeld, book: Pick<SessionRegister, 'subscribe'>, scope: () => string) {
  let pending = false
  let disposed = false
  let generation = 0
  let result: { key: string; reason: CoreHeldReason | undefined; at: number } | undefined
  async function refresh() {
    if (pending || disposed) return
    pending = true
    const version = generation
    const key = scope()
    const reason = await held.by().catch(() => 'not-checked' as const)
    pending = false
    if (disposed) return
    if (version !== generation) return void refresh()
    result = { key, reason, at: performance.now() }
  }
  const changes = book.subscribe(() => {
    generation++
    result = undefined
    queueMicrotask(() => void refresh())
  })

  void refresh()
  return {
    refresh,
    reason(): CoreHeldReason | undefined {
      const definite = held.now()
      if (definite && definite !== 'not-checked') return definite
      if (!result || result.key !== scope() || performance.now() - result.at > 2500) return 'not-checked'
      // Ein frischer Grund bleibt aussagekräftig. Eine frühere Freigabe überstimmt dagegen keine ungeprüfte Eingabe.
      return result.reason ?? definite
    },
    dispose() {
      disposed = true
      changes.dispose()
    }
  }
}
