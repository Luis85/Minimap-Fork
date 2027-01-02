/**
 * Was der Rechner den Einstellungen zuletzt sagte (remote-control/287): Beim nächsten Öffnen steht es sofort da, bis die
 * neue Antwort kommt. Nur im Speicher der Seite; mit dem Zugang ist es vergessen.
 */
import { inject, provide, shallowReactive, type InjectionKey } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import type { RemoteUpdate } from '../../../../shared/remote/update'

interface Known {
  offer: RemoteOffer | undefined
  update: RemoteUpdate
}
const key: InjectionKey<Known> = Symbol('known')
const nothing = (): Known => ({ offer: undefined, update: {} })

/** Einmal je Seite (`use-page.ts`). */
export function provideKnown(): { forget(): void } {
  const known = shallowReactive(nothing())
  provide(key, known)
  return { forget: () => void Object.assign(known, nothing()) }
}

export function useKnown(): Known {
  const found = inject(key)
  if (!found) throw new Error('Kein letzter Stand: PhoneApp.vue stellt ihn bereit.')
  return found
}
