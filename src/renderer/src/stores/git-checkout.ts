import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { GitCheckoutStream } from '../../../shared/contract/git-watch'
import { followStream } from '../app/follow-stream'
import type { CheckoutStatus } from '../../../shared/git/checkout-status'

/**
 * Der Zustand des Checkouts der Umgebung dieses Fensters (app-rahmen/48, ADR 0017).
 * Ein Beobachter für alle, die ihn zeigen: Der erste meldet sich an, der letzte lässt los.
 */
export const useGitCheckoutStore = defineStore('git-checkout', () => {
  /** Nichts ohne Repo, ohne nutzbares Git oder bei einem Fehler: Dann zeigt die Statusleiste nur den Branch. */
  const checkout = ref<CheckoutStatus | null>(null)
  let users = 0
  let stop: (() => void) | undefined

  /** Beginnt zu beobachten; gibt zurück, was wieder loslässt. */
  function watch(): () => void {
    if (users++ === 0) {
      const seen = (now: { checkout: CheckoutStatus | null }) => (checkout.value = now.checkout)
      // Bricht der Strom ab, gilt der letzte Stand, bis er wieder beginnt.
      const handlers = { snapshot: seen, change: seen, failed: () => undefined }
      stop = followStream<GitCheckoutStream>('git.watch-checkout', {}, handlers)
    }
    let released = false
    return () => {
      if (released) return
      released = true
      if (--users === 0) {
        stop?.()
        stop = undefined
        checkout.value = null
      }
    }
  }

  return { checkout, watch }
})
