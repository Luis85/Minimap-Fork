/**
 * Was die Handyseite von den zuletzt geöffneten Sessions zeigte (remote-control/58): Wer zurückkehrt, sieht es sofort,
 * und das Neue ersetzt es. Nur im Speicher der Seite; mit dem Zugang ist es vergessen.
 */
import { inject, provide, type InjectionKey } from 'vue'
import type { RemoteHistory, RemoteView } from '../../../../shared/remote'
import type { Message } from '../api/sessions'
import { RecentCache } from '../../../../shared/environment/recent-cache'

interface Seen {
  view: RemoteView
  history: RemoteHistory | undefined
}
/** Ein Verlauf kann groß sein; mehr als diese öffnet man selten im Wechsel. */
const KEPT = 6

interface Store {
  current: RecentCache<string, Seen>
  /**
   * Je Session die Nachricht, von der offen ist, ob sie ankam. Eine andere Ansicht derselben Session schickt sie mit
   * derselben Kennung; so kommt sie nicht doppelt an (remote-control/269).
   */
  open: Map<string, Message>
}
export const seenKey: InjectionKey<Store> = Symbol('seen')

export const createSeen = (): Store => ({ current: new RecentCache(KEPT), open: new Map() })

/** Einmal je Seite (`use-page.ts`). */
export function provideSeen(): { forget(): void } {
  const store = createSeen()
  provide(seenKey, store)
  return { forget: () => void Object.assign(store, createSeen()) }
}

interface OfSession {
  last: Seen | undefined
  keep(seen: Seen): void
  /** Den Chat gibt es nicht mehr: Beim Wiederkommen steht er nicht noch einmal da. */
  forget(): void
  open(): Message | undefined
  /** Ohne Nachricht: Es steht fest, ob sie ankam. */
  leaveOpen(message: Message | undefined): void
}
export function useSeen(id: string): OfSession {
  const store = inject(seenKey)
  if (!store) throw new Error('Kein letzter Stand: PhoneApp.vue stellt ihn bereit.')
  // Nach dem Entzug des Zugangs gilt ein neuer Speicher; eine späte Antwort landet im alten.
  const { current: own, open } = store
  return {
    last: own.get(id),
    keep: (seen) => own.set(id, seen),
    forget: () => own.delete(id),
    open: () => open.get(id),
    leaveOpen: (message) => void (message ? open.set(id, message) : open.delete(id))
  }
}
