/**
 * Die gemeinsame Uhr (`use-now.ts`) im Projekt `dom`, dessen Dateien sich ohne Isolation die Module teilen
 * (infrastructure/27): Nur ihr erster Nutzer stellt sie. Lässt eine Datei einen Nutzer stehen, sähen die folgenden deren
 * Zeit statt der eigenen. `setup-dom.ts` fragt darum vor und nach jeder Datei.
 */
import { vi } from 'vitest'
import { effectScope } from 'vue'

/** Ob noch jemand die Uhr hält: Dann stellt ein neuer Nutzer sie nicht. Stellt danach die echte Zeit wieder her. */
export async function clockHeld(): Promise<boolean> {
  // Erst hier: Nach `vi.resetModules` gilt die Uhr der frischen Module.
  const { useNow } = await import('../../src/renderer/src/composables/use-now')
  const scope = effectScope()
  vi.useFakeTimers({ toFake: ['Date'], now: 0 })
  const now = scope.run(() => useNow().value)
  scope.stop()
  vi.useRealTimers()
  return now !== 0
}
