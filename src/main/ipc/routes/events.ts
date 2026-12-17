/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14, ADR 0027): Eine
 * Verbindung jeder Art nennt die Namen, die sie bekommen will; die Abos
 * (`liveEvents` in `page/event-sink.ts`) enden mit ihrem Bereich. Nachgelesen
 * wird aus dem Journal (erweiterungen/15, Port `EventJournal`).
 */
import { events } from '../../../shared/contract/events/subscribe'
import type { LiveEvents } from '../../page/event-sink'
import type { Disposable } from '../../ports/disposable'
import type { EventJournal } from '../../ports/event-journal'
import type { AppRouter } from '../sender'

export function routeEvents(
  router: AppRouter,
  live: Pick<LiveEvents, 'subscribe' | 'ack'>,
  journal: Pick<EventJournal, 'since'>
): Disposable {
  return router.area(events, {
    subscribe: ({ names }, sender) => live.subscribe(sender, names),
    ack: ({ id }, sender) => live.ack(sender, id),
    since: ({ cursor }) => journal.since(cursor)
  })
}
