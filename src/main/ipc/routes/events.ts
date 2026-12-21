/**
 * Das Abo der Ereignisse des Katalogs (erweiterungen/14, ADR 0027): Eine
 * Verbindung jeder Art nennt die Namen, die sie bekommen will; die Abos
 * (`liveEvents` in `page/event-sink.ts`) enden mit ihrem Bereich. Nachgelesen
 * wird aus dem Journal (erweiterungen/15, Port `EventJournal`). Eigene Ereignisse
 * `ext.<id>.*` (erweiterungen/16) liefert `since` nur, solange der Katalog sie
 * kennt (`accepts`); ohne Katalog nur die des Kerns. Ein Ereignis einer
 * Kern-Erweiterung, die nicht läuft, nennt `subscribe` mit Grund (`refusal`,
 * architecture/123); das Abo gilt trotzdem, damit ihre Ereignisse nach dem
 * Einschalten ohne neue Anmeldung kommen (architecture/124). Ein Filter `where`,
 * der nicht zur Nutzlast eines Ereignisses des Katalogs passt, gilt nicht
 * (`invalid-where`); für `ext.<id>.*` kennt der Kern hier nur die Form.
 */
import type { CoreEvent } from '../../../shared/contract/events'
import { isExtEventName } from '../../../shared/contract/events/extension'
import { fitsWhere } from '../../../shared/contract/events/fits-where'
import { events, type SubscribeReason } from '../../../shared/contract/events/subscribe'
import type { LiveEvents } from '../../page/event-sink'
import type { Disposable } from '../../ports/disposable'
import type { EventJournal } from '../../ports/event-journal'
import type { AppRouter } from '../sender'

/** Der Katalog zur Laufzeit: was zum Nachlesen gehört und welcher Name gerade nichts bringt. */
interface RuntimeCatalog {
  accepts(event: CoreEvent): boolean
  /** Der Grund, den die Antwort nennt; abonniert wird der Name trotzdem. Ohne Angabe kein Grund. */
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
    subscribe({ names, where }, sender) {
      const invalid = names.filter((name) => !fitsWhere(name, where))
      // Eigene Ereignisse der Nutzer-Erweiterungen abonniert der Kern wie bisher (erweiterungen/16).
      const off = names.flatMap((name) => {
        const reason = isExtEventName(name) || invalid.includes(name) ? undefined : catalog.refusal?.(name)
        return reason ? [{ name, reason }] : []
      })
      const valid = names.filter((name) => !invalid.includes(name))
      if (valid.length > 0) live.subscribe(sender, valid, where)
      return { refused: [...invalid.map((name) => ({ name, reason: 'invalid-where' as const })), ...off] }
    },
    ack: ({ id }, sender) => live.ack(sender, id),
    since: ({ cursor }) => journal.since(cursor, catalog.accepts)
  })
}
