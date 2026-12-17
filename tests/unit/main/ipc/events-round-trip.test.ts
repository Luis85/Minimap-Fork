/**
 * Abo der Ereignisse des Katalogs über den echten Router (erweiterungen/14):
 * `events.on` aus dem echten `createApi` auf dem Transport über Rahmen, ein
 * `MessageChannel` von Node dazwischen, dahinter `router.serve` mit der Route
 * `events.subscribe`, dem Sink und den Abos der Verbindungen. Gezeigt wird die
 * Reihenfolge der Ereignisse und das Ende des Abos mit dem Bereich der Verbindung.
 */
import { MessageChannel, type MessagePort } from 'node:worker_threads'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApi } from '@src/shared/contract/client'
import { streamOf } from '@tests/connection-ipc/port-frames'
import type { CoreEvent } from '@src/shared/contract/events'
import { connectFrames } from '@src/shared/contract/frame-transport'
import { createRouter } from '@src/main/ipc/router'
import { routeEvents } from '@src/main/ipc/routes/events'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createEventSink, liveEvents } from '@src/main/page/event-sink'
import type { RouterIpc } from '@src/main/ports/app-shell'
import type { Connection } from '@src/main/ports/connection'
import type { ConnectionIpc } from '@src/main/ports/connection-ipc'
import { memoryJournal } from '@tests/fakes/event-journal'
import { sid } from '@tests/fakes/session-id'
import { eventIdOf } from '@src/shared/brands'

const ports: MessagePort[] = []
afterEach(() => {
  for (const port of ports.splice(0)) port.close()
})

const noWindows: RouterIpc<{ sender: Connection }> = {
  handle: () => {},
  removeHandler: () => {},
  on: () => {},
  removeListener: () => {}
}

const BUILD = 'build-1'

async function connected() {
  const { port1, port2 } = new MessageChannel()
  ports.push(port1, port2)
  const ipc: ConnectionIpc = {
    onConnection(listener) {
      listener({ kind: 'extension-host', ...streamOf(port1) })
      return { dispose: () => {} }
    }
  }
  const scopes = createConnectionScopes(vi.fn())
  const live = liveEvents(scopes.scopeOf)
  const journal = memoryJournal()
  const sink = createEventSink({ boot: 'b1', now: () => 42, outlets: [live, journal] })
  const router = createRouter(noWindows, () => false, vi.fn())
  routeEvents(router, live, journal)
  router.serve(ipc, { build: BUILD, boot: { host: { id: 'linux' }, language: 'de' }, scopes })
  const client = await connectFrames(streamOf(port2), { build: BUILD })
  if ('reason' in client) throw new Error(client.reason)
  return { api: createApi(client.transport), client, live, sink }
}

describe('events.on über den echten Router', () => {
  it('liefert die abonnierten Ereignisse in der Reihenfolge des Sinks, andere nicht', async () => {
    const { api, live, sink } = await connected()
    const seen: CoreEvent[] = []
    api.events.on('session.status-changed', (event) => seen.push(event))
    api.events.on('session.ended', (event) => seen.push(event))
    await vi.waitFor(() => expect(live.count()).toBe(1))

    sink.publish('session.status-changed', { sessionId: sid('s1'), status: 'running' })
    sink.publish('environment.opened', { environment: '/repo' as never })
    sink.publish('session.ended', { sessionId: sid('s1') })
    sink.publish('session.status-changed', { sessionId: sid('s2'), status: 'needs-you' })

    await vi.waitFor(() => expect(seen).toHaveLength(3))
    expect(seen.map((event) => [event.id, event.name])).toEqual([
      ['b1:1', 'session.status-changed'],
      ['b1:3', 'session.ended'],
      ['b1:4', 'session.status-changed']
    ])
    expect(seen[0]).toEqual({
      name: 'session.status-changed',
      id: 'b1:1',
      at: 42,
      payload: { sessionId: 's1', status: 'running' }
    })
  })

  it('abgemeldet bekommt der Handler nichts mehr', async () => {
    const { api, live, sink } = await connected()
    const handler = vi.fn()
    const off = api.events.on('session.ended', handler)
    await vi.waitFor(() => expect(live.count()).toBe(1))

    off()
    sink.publish('session.ended', { sessionId: sid('s1') })
    await new Promise((resolve) => setTimeout(resolve, 20))

    expect(handler).not.toHaveBeenCalled()
  })

  it('schließt die Verbindung, endet mit ihrem Bereich das Abo', async () => {
    const { api, client, live, sink } = await connected()
    api.events.on('session.ended', vi.fn())
    await vi.waitFor(() => expect(live.count()).toBe(1))

    client.close()

    await vi.waitFor(() => expect(live.count()).toBe(0))
    expect(() => sink.publish('session.ended', { sessionId: sid('s1') })).not.toThrow()
  })

  it('liest über events.since aus dem Journal nach, was nach dem Cursor kam; ein unbekannter liefert expired', async () => {
    const { api, sink } = await connected()
    sink.publish('session.ended', { sessionId: sid('s1') })
    sink.publish('environment.opened', { environment: '/repo' as never })
    sink.publish('session.ended', { sessionId: sid('s2') })

    const read = await api.events.since(eventIdOf('b1', 1))

    expect(read).toEqual({
      events: [
        { name: 'environment.opened', id: 'b1:2', at: 42, payload: { environment: '/repo' } },
        { name: 'session.ended', id: 'b1:3', at: 42, payload: { sessionId: 's2' } }
      ],
      more: false
    })
    expect(await api.events.since(eventIdOf('a0', 1))).toEqual({ reason: 'expired' })
  })
})
