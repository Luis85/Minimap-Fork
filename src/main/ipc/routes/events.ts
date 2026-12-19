/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14, ADR 0027): Eine
 * Verbindung jeder Art nennt die Namen, die sie bekommen will; die Abos
 * (`liveEvents` in `page/event-sink.ts`) enden mit ihrem Bereich. Nachgelesen
 * wird aus dem Journal (erweiterungen/15, Port `EventJournal`). Eigene Ereignisse
 * `ext.<id>.*` (erweiterungen/16) liefert `since` nur, solange der Katalog sie
 * kennt (`accepts`); ohne Katalog nur die des Kerns. Ein Ereignis einer
 * Kern-Erweiterung, die nicht läuft, abonniert `subscribe` nicht, sondern nennt
 * es mit Grund (`refusal`, architecture/123).
 */
import type { CoreEvent } from '../../../shared/contract/events'
import { isExtEventName } from '../../../shared/contract/events/extension'
import { events, type SubscribeReason } from '../../../shared/contract/events/subscribe'
import type { LiveEvents } from '../../page/event-sink'
import type { Disposable } from '../../ports/disposable'
import type { EventJournal } from '../../ports/event-journal'
import type { AppRouter } from '../sender'

/** Der Katalog zur Laufzeit: was zum Nachlesen gehört und was nicht abonniert wird. */
export interface RuntimeCatalog {
  accepts(event: CoreEvent): boolean
  /** Ohne Angabe wird jeder Name abonniert. */
  refusal?(name: string): SubscribeReason | undefined
}

const kernelOnly: RuntimeCatalog = { accepts: ({ name }) => !name.startsWith('ext.') }

export function routeEvents(
  router: AppRouter,
  live: Pick<LiveEvents, 'subscribe' | 'ack'>,
  journal: Pick<EventJournal, 'since'>,
  catalog: RuntimeCatalog = kernelOnly
): Disposable {
  return router.area(events, {
    subscribe({ names }, sender) {
      // Eigene Ereignisse der Nutzer-Erweiterungen abonniert der Kern wie bisher (erweiterungen/16).
      const refused = names.flatMap((name) => {
        if (isExtEventName(name)) return []
        const reason = catalog.refusal?.(name)
        return reason ? [{ name, reason }] : []
      })
      live.subscribe(
        sender,
        names.filter((name) => !refused.some((one) => one.name === name))
      )
      return { refused }
    },
    ack: ({ id }, sender) => live.ack(sender, id),
    since: ({ cursor }) => journal.since(cursor, catalog.accepts)
  })
}
