/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14): `events.on(name, handler)`
 * in der Oberfläche (`window.minimap.events`), später ebenso im Erweiterungs-Host.
 * Die erste Anmeldung eines Namens meldet ihn dem Kern (`events.subscribe`); der
 * Kern schickt ihn ab dann über `evt` im Strom der Verbindung, bis ihr Bereich
 * endet (Schließen, Neuladen, Absturz). Abmelden wirkt nur hier: Der Kern hört
 * erst mit dem Bereich auf, Ereignisse sind selten (Q34).
 */
import * as v from 'valibot'
import { CLIENT_KINDS, message } from '../define'
import type { Listen } from '../client'
import { coreEventNames, type CoreEventName, type CoreEventOf } from './index'

/** Die Nachricht, mit der eine Verbindung Namen des Katalogs abonniert. */
export const events = {
  subscribe: message('events.subscribe', {
    in: v.object({ names: v.pipe(v.array(v.picklist(coreEventNames)), v.maxLength(coreEventNames.length)) }),
    reads: true,
    clients: CLIENT_KINDS
  })
}

/** Was ein Client von den Ereignissen des Katalogs sieht. */
export interface EventsApi {
  /** Meldet `handler` für das Ereignis `name` an; gibt das Abmelden zurück. */
  on<N extends CoreEventName>(name: N, handler: (event: CoreEventOf<N>) => void): () => void
}

/** `events.on` über die Verteilung von `createApi` (`listen`) und die Nachricht `subscribe`. */
export function eventsApi(listen: Listen, subscribe: (input: { names: CoreEventName[] }) => void): EventsApi {
  const asked = new Set<CoreEventName>()
  return {
    on(name, handler) {
      const off = listen(name, (value) => handler(value as CoreEventOf<typeof name>))
      if (!asked.has(name)) {
        asked.add(name)
        subscribe({ names: [name] })
      }
      return off
    }
  }
}
