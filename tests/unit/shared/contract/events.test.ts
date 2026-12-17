/** Der Ereigniskatalog im Vertrag und `events.on` im Client (erweiterungen/14). */
import { describe, expect, it, vi } from 'vitest'
import { createApi } from '@src/shared/contract/client'
import { contract, contractEntries } from '@src/shared/contract'
import { CLIENT_KINDS } from '@src/shared/contract/define'
import { coreEventNames, coreEvents } from '@src/shared/contract/events'
import { createFakeTransport } from '@tests/support/fake-transport'

describe('Katalog im Vertrag', () => {
  it('jedes Ereignis des Katalogs ist ein Eintrag des Vertrags, Kanal gleich Name, für jede Art von Verbindung', () => {
    expect(coreEventNames).toEqual([...new Set(coreEventNames)])
    for (const entry of coreEvents) {
      expect(contractEntries).toContain(entry)
      expect(entry.channel).toBe(entry.name)
      expect(entry.clients).toEqual(CLIENT_KINDS)
    }
  })

  it('ein Ereignis ohne Angabe bleibt bei Fenstern', () => {
    expect(contract.settings.changed.clients).toEqual(['window'])
  })

  it('events.subscribe nimmt nur Namen des Katalogs und jede Art von Verbindung', () => {
    expect(contract.events.subscribe.clients).toEqual(CLIENT_KINDS)
    expect(contract.events.subscribe.reads).toBe(true)
  })
})

describe('events.on', () => {
  function connected() {
    const fake = createFakeTransport()
    const subscribed = vi.fn()
    fake.answer(contract.events.subscribe, subscribed)
    return { fake, subscribed, api: createApi(fake.transport) }
  }
  const ended = { name: 'session.ended', id: 'b:1', at: 1, payload: { sessionId: 's1' } }

  it('meldet einen Namen dem Kern einmal, beim ersten Abo, und verteilt an jede Anmeldung', () => {
    const { fake, subscribed, api } = connected()
    const first = vi.fn()
    const second = vi.fn()

    api.events.on('session.ended', first)
    api.events.on('session.ended', second)
    fake.emitChannel('session.ended', ended)

    expect(subscribed).toHaveBeenCalledTimes(1)
    expect(subscribed).toHaveBeenCalledWith({ names: ['session.ended'] })
    expect(first).toHaveBeenCalledWith(ended)
    expect(second).toHaveBeenCalledWith(ended)
  })

  it('nach dem Abmelden bekommt der Handler nichts mehr, andere Namen nie', () => {
    const { fake, api } = connected()
    const handler = vi.fn()
    const off = api.events.on('session.ended', handler)
    api.events.on('ticket.moved', vi.fn())

    off()
    fake.emitChannel('session.ended', ended)

    expect(handler).not.toHaveBeenCalled()
  })

  it('ein Ereignis, dessen Hülle nicht passt, weist der Fake-Transport ab', () => {
    const { fake, api } = connected()
    api.events.on('session.ended', vi.fn())

    expect(() =>
      fake.emitChannel('session.ended', { ...ended, payload: { sessionId: 's1', text: 'x' }, id: 'kaputt' })
    ).toThrow()
  })
})
