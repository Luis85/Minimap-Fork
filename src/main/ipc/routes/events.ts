/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14, ADR 0027): Eine
 * Verbindung jeder Art nennt die Namen, die sie bekommen will; die Abos
 * (`liveEvents` in `page/event-sink.ts`) enden mit ihrem Bereich.
 */
import { events } from '../../../shared/contract/events/subscribe'
import type { LiveEvents } from '../../page/event-sink'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'

export function routeEvents(router: AppRouter, live: Pick<LiveEvents, 'subscribe'>): Disposable {
  return router.area(events, { subscribe: ({ names }, sender) => live.subscribe(sender, names) })
}
