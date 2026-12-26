/**
 * Der Strom der Ereignisse für Aufrufer des Katalogs im Zusammenbau (agenten-zugriff/42): der Ausgang des Sinks im
 * Hauptprozess, das Journal und die Regel des Datenordners. Er hängt an keinem Fenster und lebt so lange wie der Kern.
 */
import type { EventId } from '../../shared/brands'
import type { PathPlatform } from '../../shared/path-containment'
import type { AgentApiHandlerParts } from '../agent-api'
import { closedEvents } from '../data-folder'
import { pluginEventCatalog } from '../ipc/plugins/plugin-events'
import type { LocalEvents } from '../page/local-events'
import type { DataFolder } from '../ports/data-folder'
import type { EventJournal } from '../ports/event-journal'

interface Sources {
  events: Pick<LocalEvents, 'every'>
  journal: Pick<EventJournal, 'since'>
  dataFolder: DataFolder | undefined
  /** Läuft die Kern-Erweiterung `id`? */
  running(id: string): boolean
  platform: PathPlatform
}

export function eventFeed({ events, journal, dataFolder, running, platform }: Sources) {
  let latest: EventId | undefined
  // Zuerst angemeldet: `latest` steht schon, wenn ein Strom dasselbe Ereignis bekommt.
  events.every(({ id }) => (latest = id))
  return {
    journal,
    every: events.every,
    latest: () => latest,
    accepts: pluginEventCatalog(running).accepts,
    closedFor: (caller) => closedEvents(dataFolder, caller),
    platform
  } satisfies AgentApiHandlerParts['events']
}
