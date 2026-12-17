/**
 * Der Sink der Ereignisse des Katalogs (erweiterungen/14, ADR 0027) und sein
 * erster Ausgang, die Abos der Verbindungen. Der Zusammenbau baut beides
 * einmal (`app/compose.ts`); die Stellen im Kern bekommen nur den Port
 * `EventSink` (`ports/event-sink.ts`).
 */
import { eventIdOf, type ConnectionId, type EventId } from '../../shared/brands'
import { outgoingProblem } from '../../shared/contract/define'
import { coreEventEntry, type CoreEvent, type CoreEventEntry, type CoreEventName } from '../../shared/contract/events'
import type { Connection } from '../ports/connection'
import type { EventOutlet, EventSink } from '../ports/event-sink'
import type { ScopeOf } from './connection-scope'
import { checkOutgoing } from './outgoing'
import { publish } from './publish'

interface EventSinkParts {
  /** Die Startkennung: neu je Start der App, Kleinbuchstaben und Ziffern. */
  boot: string
  now(): number
  outlets: readonly EventOutlet[]
  /** Wohin ein Ausgang meldet, der wirft. Ohne Angabe in die Konsole. */
  log?(operation: string, error: unknown): void
}

/** Eine Startkennung für `createEventSink`: die Zeit des Starts in Basis 36. */
function bootId(startedAt: number): string {
  return Math.floor(startedAt).toString(36)
}

/**
 * Nimmt jedes Ereignis an, vergibt `id` und `at`, prüft die Hülle gegen den
 * Vertrag (immer; in Vitest wirft eine Abweichung, `checkOutgoing`) und gibt sie jedem
 * Ausgang. Was nicht passt, geht nicht hinaus und verbraucht keine Nummer.
 */
export function createEventSink({ boot, now, outlets, log }: EventSinkParts): EventSink {
  let last = 0
  const report = log ?? ((operation, error) => console.error(operation, error))
  return {
    publish(name, payload) {
      const entry = coreEventEntry(name)
      const event: CoreEvent = { name, id: eventIdOf(boot, last + 1), at: now(), payload }
      // Immer geprüft, auch im ausgelieferten Build: Ereignisse sind selten, und ins Journal darf kein Inhalt.
      const problem = outgoingProblem(entry, event)
      if (problem !== undefined) {
        // In Vitest wirft das; sonst steht die Abweichung im Protokoll.
        checkOutgoing(entry, event, () => {})
        return report('Ereignis melden', new Error(problem))
      }
      last += 1
      for (const outlet of outlets) {
        try {
          outlet.deliver(event)
        } catch (error) {
          report(`Ereignis ${name} weitergeben`, error)
        }
      }
    }
  }
}

/** Die Abos der Verbindungen: welche Verbindung welche Namen bekommt. */
export interface LiveEvents extends EventOutlet {
  /** Ab jetzt bekommt `connection` diese Namen, bis ihr Bereich endet. */
  subscribe(connection: Connection, names: readonly CoreEventName[]): void
  /** `connection` hat alles bis zum Ereignis `id` verarbeitet: Ihre Plätze bis dahin werden frei. */
  ack(connection: Pick<Connection, 'id'>, id: EventId): void
  /** Wie viele Verbindungen gerade etwas abonniert haben. */
  count(): number
}

/**
 * So viele Ereignisse darf eine Verbindung unquittiert haben (erweiterungen/15).
 * Ereignisse sind selten (Q34); ein Schub entsteht nur, wenn sich viele Ordner
 * auf einmal ändern. Ein Client, der nachkommt, quittiert in derselben Runde.
 */
export const EVENT_QUEUE_LIMIT = 1_000

interface Subscriber {
  readonly connection: Connection
  readonly names: Set<CoreEventName>
  /** Was die Verbindung bekam und noch nicht quittiert hat, in der Reihenfolge. */
  readonly unacked: EventId[]
}

/**
 * Der Ausgang zu den Verbindungen: Jedes Ereignis geht an jede Verbindung, die
 * seinen Namen abonniert hat und deren Art es nennt (`clients`), als `evt` mit
 * dem Namen als Kanal, in der Reihenfolge des Sinks. Das Abo gehört dem Bereich
 * der Verbindung (`scopeOf`) und endet mit ihm.
 *
 * Gegendruck (erweiterungen/15, ADR 0027): Je Verbindung stehen höchstens
 * `limit` Ereignisse unquittiert aus (`ack`, Nachricht `events.ack`). Passt das
 * nächste nicht mehr hinein, trennt der Kern sie mit `slow-consumer` und schickt
 * es nicht; der Client liest über den Cursor nach. Lieber trennen als auslassen:
 * Kein Ereignis fällt still weg. Ein Fenster lässt sich nicht trennen
 * (`disconnect` fehlt); es bekommt weiter alles.
 */
export function liveEvents(scopeOf: ScopeOf, limit = EVENT_QUEUE_LIMIT): LiveEvents {
  const subscribers = new Map<ConnectionId, Subscriber>()

  /** Schickt `event` an `subscriber`, oder trennt die Verbindung, wenn ihre Warteschlange voll ist. */
  function offer(subscriber: Subscriber, entry: CoreEventEntry, event: CoreEvent): void {
    const { connection, unacked } = subscriber
    if (!connection.disconnect) return publish(connection, entry, event)
    if (unacked.length >= limit) {
      subscribers.delete(connection.id)
      return connection.disconnect('slow-consumer')
    }
    unacked.push(event.id)
    publish(connection, entry, event)
  }

  return {
    subscribe(connection, names) {
      const scope = scopeOf(connection)
      if (!scope.alive) return
      let known = subscribers.get(connection.id)
      if (!known) {
        const created: Subscriber = { connection, names: new Set<CoreEventName>(), unacked: [] }
        known = created
        subscribers.set(connection.id, created)
        scope.own({
          dispose: () => {
            if (subscribers.get(connection.id) === created) subscribers.delete(connection.id)
          }
        })
      }
      for (const name of names) known.names.add(name)
    },
    ack(connection, id) {
      const unacked = subscribers.get(connection.id)?.unacked
      const index = unacked?.indexOf(id) ?? -1
      if (index >= 0) unacked?.splice(0, index + 1)
    },
    count: () => subscribers.size,
    deliver(event) {
      const name = event.name as CoreEventName
      const entry: CoreEventEntry = coreEventEntry(name)
      for (const subscriber of [...subscribers.values()]) {
        if (subscriber.names.has(name) && entry.clients.includes(subscriber.connection.kind)) {
          offer(subscriber, entry, event)
        }
      }
    }
  }
}

/**
 * Sink und Abos eines Starts, wie der Zusammenbau sie baut: Startkennung aus der
 * Zeit des Starts, die Uhr des Systems, erster Ausgang das Journal
 * (erweiterungen/15), dann die Abos der Verbindungen. So steht ein Ereignis im
 * Journal, bevor eine Verbindung es sieht: Wer danach mit seiner `id` nachliest, findet es.
 */
export function createEvents(
  scopeOf: ScopeOf,
  log: (operation: string, error: unknown) => void,
  journal: EventOutlet
): { events: EventSink; liveEvents: LiveEvents } {
  const live = liveEvents(scopeOf)
  return {
    events: createEventSink({ boot: bootId(Date.now()), now: Date.now, outlets: [journal, live], log }),
    liveEvents: live
  }
}
