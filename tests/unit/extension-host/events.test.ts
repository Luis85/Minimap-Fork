/**
 * Ereignisse im Erweiterungs-Host mit `where` und `once` (architecture/124): eine Verbindung für alle Haupt-Teile, je
 * Name und Filter eine Anmeldung beim Kern, jeder Handler bekommt nur Passendes und jedes Ereignis einmal.
 */
import { describe, expect, it, vi } from 'vitest'
import { hostEvents } from '@src/extension-host/events'
import { contract } from '@src/shared/contract'
import { createApi } from '@src/shared/contract/client'
import { createFakeTransport } from '@tests/support/fake-transport'

function connected() {
  const fake = createFakeTransport()
  const subscribed = vi.fn((_input: unknown) => ({ refused: [] }))
  fake.answer(contract.events.subscribe, subscribed as never)
  return { fake, subscribed, events: hostEvents(createApi(fake.transport).events) }
}

const moved = (id: number, ticket: string, to: string) => ({
  name: 'ticket.moved',
  id: `b:${id}`,
  at: 1,
  payload: { environment: '/repo', ticket, from: 'build', to }
})

describe('hostEvents mit where', () => {
  it('meldet je Filter beim Kern an und gibt jedem Handler nur Passendes, jedes Ereignis einmal', () => {
    const { fake, subscribed, events } = connected()
    const verify = vi.fn()
    const git = vi.fn()
    const all = vi.fn()

    events.on('ticket.moved', verify, { where: { to: 'verify' } })
    events.on('ticket.moved', git, { where: { ticket: { prefix: '.scratch/git/' } } })
    events.on('ticket.moved', all)
    fake.emitChannel('ticket.moved', moved(1, '.scratch/git/1.md', 'verify'))
    fake.emitChannel('ticket.moved', moved(2, '.scratch/inbox/2.md', 'build'))

    expect(subscribed).toHaveBeenCalledTimes(3)
    expect(verify.mock.calls.map(([event]) => event.id)).toEqual(['b:1'])
    expect(git.mock.calls.map(([event]) => event.id)).toEqual(['b:1'])
    expect(all.mock.calls.map(([event]) => event.id)).toEqual(['b:1', 'b:2'])
  })

  it('once ruft einmal und meldet sich ab', () => {
    const { fake, events } = connected()
    const handler = vi.fn()

    events.once('ticket.moved', handler, { where: { to: 'verify' } })
    fake.emitChannel('ticket.moved', moved(1, 'a.md', 'build'))
    fake.emitChannel('ticket.moved', moved(2, 'b.md', 'verify'))
    fake.emitChannel('ticket.moved', moved(3, 'c.md', 'verify'))

    expect(handler.mock.calls.map(([event]) => event.id)).toEqual(['b:2'])
  })

  it('derselbe Handler zweimal angemeldet: zwei Abmeldungen, je eine wirkt für sich', () => {
    const { fake, events } = connected()
    const handler = vi.fn()

    const first = events.on('ticket.moved', handler)
    events.on('ticket.moved', handler)
    first()
    fake.emitChannel('ticket.moved', moved(1, 'a.md', 'build'))

    expect(handler).toHaveBeenCalledTimes(1)
  })
})
