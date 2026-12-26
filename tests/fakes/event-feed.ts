/**
 * Die Ereignisse für `events.subscribe` über dem echten Sink (agenten-zugriff/42), wie der Zusammenbau sie steckt
 * (`eventFeed`); das Journal steht im Speicher.
 */
import { eventFeed } from '../../src/main/app/event-feed'
import { createEventSink } from '../../src/main/page/event-sink'
import { localEvents } from '../../src/main/page/local-events'
import type { DataFolder } from '../../src/main/ports/data-folder'
import { eventOwner } from '../../src/shared/contract/events'
import { memoryJournal } from './event-journal'

export function sinkWithFeed({ rule, boot = 'b1' }: { rule?: DataFolder | undefined; boot?: string } = {}) {
  const journal = memoryJournal()
  const local = localEvents((_operation, error) => {
    throw error
  })
  const sink = createEventSink({ boot, now: () => 42, outlets: [journal, local] })
  const off = new Set<string>()
  return {
    journal,
    sink,
    feed: eventFeed({
      events: local,
      journal,
      dataFolder: rule,
      running: (id) => !off.has(id),
      platform: 'posix'
    }),
    publish: (name: string, payload: unknown) =>
      eventOwner(name) === 'core' ? sink.publish(name as never, payload as never) : sink.publishPlugin(name, payload),
    /** Schaltet eine Kern-Erweiterung ab. */
    turnOff: (id: string) => void off.add(id)
  }
}
