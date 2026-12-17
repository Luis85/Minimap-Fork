/**
 * Der Sink des Kerns (erweiterungen/14): Konformität und die Weitergabe an die
 * Abos der Verbindungen. Ein Abo endet mit dem Bereich seiner Verbindung.
 */
import { describe, expect, it, vi } from 'vitest'
import { createEventSink, createEvents, liveEvents } from '@src/main/page/event-sink'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { CoreEvent } from '@src/shared/contract/events'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { memoryJournal } from '@tests/fakes/event-journal'
import { sid } from '@tests/fakes/session-id'
import { eventSinkConformance } from '../../../event-sink/conformance'

eventSinkConformance('createEventSink', (boot, now) => {
  const delivered: CoreEvent[] = []
  return {
    sink: createEventSink({ boot, now, outlets: [{ deliver: (event) => delivered.push(event) }] }),
    delivered: () => delivered
  }
})

function live() {
  const scopes = createConnectionScopes(vi.fn())
  const subscriptions = liveEvents(scopes.scopeOf)
  const sink = createEventSink({ boot: 'x', now: () => 7, outlets: [subscriptions] })
  return { scopes, subscriptions, sink }
}

describe('Abos der Verbindungen', () => {
  it('bekommt nur, wer den Namen abonniert hat, über den Kanal des Namens', () => {
    const { subscriptions, sink } = live()
    const window = fakePage(1)
    const host = fakeConnection('extension-host-1', 'extension-host')
    subscriptions.subscribe(window, ['session.ended'])
    subscriptions.subscribe(host, ['environment.opened'])

    sink.publish('session.ended', { sessionId: sid('s1') })

    expect(window.send).toHaveBeenCalledWith('session.ended', {
      name: 'session.ended',
      id: 'x:1',
      at: 7,
      payload: { sessionId: 's1' }
    })
    expect(host.send).not.toHaveBeenCalled()
  })

  it('ein zweites Abo desselben Namens schickt nicht doppelt', () => {
    const { subscriptions, sink } = live()
    const window = fakePage(1)
    subscriptions.subscribe(window, ['session.ended'])
    subscriptions.subscribe(window, ['session.ended', 'session.status-changed'])

    sink.publish('session.ended', { sessionId: sid('s1') })

    expect(window.send).toHaveBeenCalledTimes(1)
  })

  it('endet der Bereich der Verbindung, endet ihr Abo', () => {
    const { scopes, subscriptions, sink } = live()
    const window = fakePage(1)
    subscriptions.subscribe(window, ['session.ended'])

    scopes.endScopeOf(window, 'reload')
    sink.publish('session.ended', { sessionId: sid('s1') })

    expect(window.send).not.toHaveBeenCalled()
    expect(subscriptions.count()).toBe(0)
  })

  it('eine geschlossene Verbindung abonniert nichts', () => {
    const { subscriptions, sink } = live()
    const window = fakePage(1)
    window.close()

    subscriptions.subscribe(window, ['session.ended'])
    sink.publish('session.ended', { sessionId: sid('s1') })

    expect(window.send).not.toHaveBeenCalled()
    expect(subscriptions.count()).toBe(0)
  })
})

describe('createEvents', () => {
  it('schreibt jedes Ereignis ins Journal (erweiterungen/15), auch ohne Abo', () => {
    const journal = memoryJournal()
    const { events } = createEvents(createConnectionScopes(vi.fn()).scopeOf, vi.fn(), journal)

    events.publish('session.ended', { sessionId: sid('s1') })
    events.publish('environment.opened', { environment: '/repo' as never })

    expect(journal.events.map((event) => [event.name, event.id.split(':')[1]])).toEqual([
      ['session.ended', '1'],
      ['environment.opened', '2']
    ])
  })
})
