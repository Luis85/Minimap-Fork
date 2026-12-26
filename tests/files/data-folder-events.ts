/**
 * Die Ereignisse der API v1 in den Welten der Probe (agenten-zugriff/65, M2-71): der echte Sink mit den Abos und dem
 * Journal, davor die Route `events.*`. Gesendet wird jedes Ereignis des Katalogs, das einen Ort nennt, mit dem
 * abgelegten Pfad in jedem Feld dafür; eine neue Art kommt so ohne Zutun dazu.
 */
import { vi } from 'vitest'
import { closedEvents } from '../../src/main/data-folder'
import { routeEvents } from '../../src/main/ipc/routes/events'
import { createConnectionScopes } from '../../src/main/page/connection-scope'
import { createEventSink, liveEvents } from '../../src/main/page/event-sink'
import type { Connection } from '../../src/main/ports/connection'
import { MAIN_PART } from '../../src/main/ports/data-folder'
import type { EventId } from '../../src/shared/brands'
import { coreEvents, eventOwner, type CoreEvent } from '../../src/shared/contract/events'
import { placesOf } from '../../src/shared/contract/events/places'
import { events } from '../../src/shared/contract/events/subscribe'
import { fakeConnection, fakePage } from '../fakes/connection'
import { memoryJournal } from '../fakes/event-journal'
import { routeHarness } from '../support/route-harness'
import { SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from './data-folder-world'
import type { ProbeEntry } from './data-folder-probe'
import type { OperationRow } from './data-folder-operations'

const TICKET = `.scratch/bereich/issues/01-${SECRET_NAME}.md`

/** Ein Ereignis ohne Ort und ohne Nutzlast. */
const MARK = { name: 'mcp-endpoint.token-renewed', payload: {} }

/** Jedes Ereignis mit einem Ort: seine Nutzlast mit der Umgebung und dem Pfad `entry` in den Feldern dafür. */
export function located(environment: string, entry: string) {
  const example = '/projects/demo'
  return coreEvents.flatMap(({ name, example: payload }) => {
    const places = placesOf({ name, payload } as CoreEvent)
    if (places === 'unclear') throw new Error(`nicht eingeordnet: ${name}`)
    if (!places.folders.length) return []
    const put = (value: unknown) =>
      value === example ? environment : places.entries.includes(String(value)) ? entry : value
    return [{ name, payload: Object.fromEntries(Object.entries(payload).map(([field, value]) => [field, put(value)])) }]
  })
}

/** Der Strom der Ereignisse über der Welt; `host` ist der Haupt-Teil einer Erweiterung, `window` das Fenster. */
export function eventsOver({ rule }: Pick<DataFolderWorld, 'rule'>) {
  const scopes = createConnectionScopes(() => {})
  const live = liveEvents(scopes.scopeOf)
  const journal = memoryJournal()
  const sink = createEventSink({ boot: 'b1', now: () => 42, outlets: [journal, live] })
  const route = routeHarness<Connection>((router) =>
    routeEvents(router, live, journal, { accepts: () => true, closed: () => closedEvents(rule, MAIN_PART) })
  )
  const connections = { host: fakeConnection('extension-host-1', 'extension-host'), window: fakePage(1) }
  type Client = keyof typeof connections
  const sent = (client: Client) => connections[client].send.mock.calls.map(([, event]) => event as CoreEvent)
  const publish = ({ name, payload }: { name: string; payload: unknown }) =>
    eventOwner(name) === 'core' ? sink.publish(name as never, payload as never) : sink.publishPlugin(name, payload)
  return {
    publish,
    subscribe: (client: Client, names: readonly string[] = coreEvents.map(({ name }) => name)) =>
      route.call(events.subscribe, { names } as never, connections[client]),
    since: (client: Client, cursor: string) =>
      route.call(events.since, { cursor: cursor as EventId }, connections[client]) as Promise<
        { events: CoreEvent[]; more: boolean } | { reason: 'expired' }
      >,
    ack: (id: string) => route.send(events.ack, { id: id as EventId }, connections.host),
    /** Was die Verbindung bis jetzt bekam: Ein letztes Ereignis ohne Ort kommt erst, wenn alle davor entschieden sind. */
    async received(client: Client) {
      publish(MARK)
      const last = journal.events.at(-1)?.id
      const seen = await vi.waitFor(() => {
        const all = sent(client)
        if (all.at(-1)?.id !== last) throw new Error('noch unterwegs')
        return all
      })
      return seen.slice(0, -1)
    }
  }
}

const row = (call: (stream: ReturnType<typeof eventsOver>) => Promise<unknown>): OperationRow => ({
  files: 'rule',
  probe: (): ProbeEntry => ({
    stored: { [TICKET]: SECRET_TEXT },
    callers: ['extension'],
    async call(world) {
      const stream = eventsOver(world)
      await stream.subscribe('host')
      // Ein erstes ohne Ort: Darauf zeigt der Cursor.
      stream.publish(MARK)
      for (const event of located(world.environment, world.entry(TICKET))) stream.publish(event)
      return call(stream)
    }
  })
})

/** Je Eintrag des Bereichs `events` seine Angabe; `extension` ist der Kanal eigener Ereignisse im Abo. */
export const EVENT_ROWS: Readonly<Record<string, OperationRow>> = {
  subscribe: row((stream) => stream.received('host')),
  since: row((stream) => stream.since('host', 'b1:1')),
  ack: { files: 'none', input: { id: 'b1:1' } }
}
