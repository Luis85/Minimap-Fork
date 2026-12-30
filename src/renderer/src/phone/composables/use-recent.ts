/**
 * Was die Handyseite zuletzt las (remote-control/374): Berichte, Unterhaltungen der Inbox, Agenten. Wer zurückkehrt, sieht
 * es sofort statt grauer Balken, und das Neue ersetzt es. Bis dahin lässt sich nichts darauf tun, was vom Stand abhängt
 * (`fresh`). Nur im Speicher der Seite; mit dem Zugang ist es vergessen.
 */
import { inject, provide, ref, shallowRef, type InjectionKey, type Ref, type ShallowRef } from 'vue'
import { RecentCache } from '../../../../shared/environment/recent-cache'

const KEPT = 12
interface Store {
  current: RecentCache<string, object>
}
const key: InjectionKey<Store> = Symbol('recent')

/** Einmal je Seite (`use-page.ts`). */
export function provideRecent(): { forget(): void } {
  const store: Store = { current: new RecentCache(KEPT) }
  provide(key, store)
  return { forget: () => void (store.current = new RecentCache(KEPT)) }
}

interface Recent<T> {
  value: ShallowRef<T | undefined>
  /** Der Rechner hat seit dem Öffnen geantwortet. */
  fresh: Ref<boolean>
  /** `kept: false`: nur jetzt zeigen und beim Wiederkommen neu lesen. */
  take(read: T, kept?: boolean): void
  /** Das gibt es nicht mehr: Beim Wiederkommen steht es nicht noch einmal da. */
  forget(): void
}
/** `of`: was es ist, mit seiner Kennung. Zwei Arten teilen sich nie einen Eintrag. */
export function useRecent<T extends object>(...of: readonly [kind: string, ...id: string[]]): Recent<T> {
  const store = inject(key)
  if (!store) throw new Error('Kein letzter Stand: PhoneApp.vue stellt ihn bereit.')
  // Nach dem Entzug des Zugangs gilt ein neuer Speicher; eine späte Antwort landet im alten.
  const own = store.current
  const place = JSON.stringify(of)
  const value: ShallowRef<T | undefined> = shallowRef()
  value.value = own.get(place) as T | undefined
  const fresh = ref(false)
  return {
    value,
    fresh,
    forget: () => own.delete(place),
    take(read, kept = true) {
      if (kept) own.set(place, read)
      else own.delete(place)
      value.value = read
      fresh.value = true
    }
  }
}
