/**
 * Ein Ausgang des Sinks für Abonnenten im Hauptprozess selbst (architecture/124): die Haupt-Teile der
 * Kern-Erweiterungen (`PluginScope.events` in `ipc/plugins/define.ts`). Sie brauchen keine Verbindung, keine Quittung
 * und keinen Gegendruck: Jeder Handler bekommt das Ereignis in derselben Runde, in der Folge des Sinks, gefiltert mit
 * `where` wie die Abos der Verbindungen. Wirft ein Handler, bekommen die übrigen es trotzdem.
 */
import type { CoreEvent } from '../../shared/contract/events'
import { onceVia, type EventsApi, type OnOptions } from '../../shared/contract/events/subscribe'
import { matchesWhere, type WhereData } from '../../shared/contract/events/where'
import type { EventOutlet } from '../ports/event-sink'

/** Abonnieren im Hauptprozess, getippt wie `events.on` und `events.once` jeder Verbindung. */
export type LocalEvents = EventOutlet & Pick<EventsApi, 'on' | 'once'>

interface Listener {
  readonly name: string
  readonly where: WhereData | undefined
  readonly handler: (event: CoreEvent) => void
}

export function localEvents(log: (operation: string, error: unknown) => void): LocalEvents {
  const listeners = new Set<Listener>()
  function on(name: string, handler: (event: CoreEvent) => void, options?: OnOptions<unknown>): () => void {
    const listener: Listener = { name, handler, where: options?.where as WhereData | undefined }
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  return {
    on: on as EventsApi['on'],
    once: onceVia(on as EventsApi['on']),
    deliver(event) {
      for (const listener of [...listeners]) {
        if (listener.name !== event.name || !matchesWhere(event.payload, listener.where)) continue
        try {
          listener.handler(event)
        } catch (error) {
          log(`Ereignis ${event.name} im Hauptprozess`, error)
        }
      }
    }
  }
}
