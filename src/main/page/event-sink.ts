/**
 * Der Sink der Ereignisse des Katalogs (erweiterungen/14, ADR 0027) und sein
 * erster Ausgang, die Abos der Verbindungen. Der Zusammenbau baut beides
 * einmal (`app/compose.ts`); die Stellen im Kern bekommen nur den Port
 * `EventSink` (`ports/event-sink.ts`).
 */
import { eventIdOf, type ConnectionId } from '../../shared/brands'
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
  /** Wie viele Verbindungen gerade etwas abonniert haben. */
  count(): number
}

/**
 * Der Ausgang zu den Verbindungen: Jedes Ereignis geht an jede Verbindung, die
 * seinen Namen abonniert hat und deren Art es nennt (`clients`), als `evt` mit
 * dem Namen als Kanal, in der Reihenfolge des Sinks. Das Abo gehört dem Bereich
 * der Verbindung (`scopeOf`) und endet mit ihm.
 */
export function liveEvents(scopeOf: ScopeOf): LiveEvents {
  const subscribers = new Map<ConnectionId, { connection: Connection; names: Set<CoreEventName> }>()
  return {
    subscribe(connection, names) {
      const scope = scopeOf(connection)
      if (!scope.alive) return
      let known = subscribers.get(connection.id)
      if (!known) {
        const created = { connection, names: new Set<CoreEventName>() }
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
    count: () => subscribers.size,
    deliver(event) {
      const name = event.name as CoreEventName
      const entry: CoreEventEntry = coreEventEntry(name)
      for (const { connection, names } of [...subscribers.values()]) {
        if (names.has(name) && entry.clients.includes(connection.kind)) publish(connection, entry, event)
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
