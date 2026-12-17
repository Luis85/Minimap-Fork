/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14): `events.on(name, handler)`
 * in der Oberfläche (`window.minimap.events`), später ebenso im Erweiterungs-Host.
 * Die erste Anmeldung eines Namens meldet ihn dem Kern (`events.subscribe`); der
 * Kern schickt ihn ab dann über `evt` im Strom der Verbindung, bis ihr Bereich
 * endet (Schließen, Neuladen, Absturz). Abmelden wirkt nur hier: Der Kern hört
 * erst mit dem Bereich auf, Ereignisse sind selten (Q34).
 */
import * as v from 'valibot'
import { eventIdSchema, type EventId } from '../../brands'
import { CLIENT_KINDS, message, request } from '../define'
import type { Listen } from '../client'
import { coreEventNames, type CoreEventName, type CoreEventOf } from './index'
import { sinceOutput } from './since'

/** Abo und Nachlesen der Ereignisse des Katalogs, für jede Art von Verbindung. */
export const events = {
  /** Die Nachricht, mit der eine Verbindung Namen des Katalogs abonniert. */
  subscribe: message('events.subscribe', {
    in: v.object({ names: v.pipe(v.array(v.picklist(coreEventNames)), v.maxLength(coreEventNames.length)) }),
    reads: true,
    clients: CLIENT_KINDS
  }),
  /** Was nach dem Cursor kam, aus dem Journal (erweiterungen/15, `./since`). */
  since: request('events.since', {
    in: v.object({ cursor: eventIdSchema }),
    out: sinceOutput,
    reads: true,
    clients: CLIENT_KINDS
  })
}

/** Die Antwort von `events.since`: Ereignisse nach dem Cursor, oder `expired`. */
export type EventsSince = v.InferOutput<typeof sinceOutput>

/** Was ein Client von den Ereignissen des Katalogs sieht. */
export interface EventsApi {
  /** Meldet `handler` für das Ereignis `name` an; gibt das Abmelden zurück. */
  on<N extends CoreEventName>(name: N, handler: (event: CoreEventOf<N>) => void): () => void
  /**
   * Was nach dem Ereignis `cursor` kam, in der Reihenfolge, höchstens
   * `JOURNAL_PAGE` (`more`: ab dem letzten weiterlesen). `expired`: den Stand neu lesen.
   */
  since(cursor: EventId): Promise<EventsSince>
}

/** Die Einträge des Bereichs `events`, wie `createApi` sie baut. */
interface EventsArea {
  subscribe(input: { names: CoreEventName[] }): void
  since(input: { cursor: EventId }): Promise<EventsSince>
}

/** `events.on` über die Verteilung von `createApi` (`listen`) und die Nachricht `subscribe`; `since` als Anfrage. */
export function eventsApi(listen: Listen, area: EventsArea): EventsApi {
  const asked = new Set<CoreEventName>()
  return {
    since: (cursor) => area.since({ cursor }),
    on(name, handler) {
      const off = listen(name, (value) => handler(value as CoreEventOf<typeof name>))
      if (!asked.has(name)) {
        asked.add(name)
        area.subscribe({ names: [name] })
      }
      return off
    }
  }
}
