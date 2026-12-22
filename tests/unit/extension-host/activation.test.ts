/**
 * Aktivieren im Erweiterungs-Host beim ersten Gebrauch (erweiterungen/19): Ein Auslöser startet einmal, erst was der
 * Teil nutzt; das auslösende Ereignis und was während `activate` kommt, bekommen seine Handler danach genau einmal.
 * Scheitert der Start, sammelt das Tor nichts mehr.
 */
import { describe, expect, it, vi } from 'vitest'
import type { CoreEvent } from '@src/shared/contract/events'
import { readManifest } from '@src/shared/extension-api/manifest'
import { hostActivation } from '@src/extension-host/activation'
import type { HostEvents } from '@src/extension-host/events'
import { probeManifest } from '@tests/support/user-probe'

/** Ereignisse wie im Host: je Name die Handler, `emit` gibt ein Ereignis allen. */
function fakeEvents() {
  const handlers = new Map<string, Set<(event: CoreEvent) => void>>()
  const on = (name: string, handler: (event: CoreEvent) => void) => {
    const set = handlers.get(name) ?? new Set()
    handlers.set(name, set)
    set.add(handler)
    return () => void set.delete(handler)
  }
  const events = { on, since: vi.fn(), catchUp: vi.fn() } as unknown as HostEvents
  const emit = (id: string) => {
    const event = { name: 'environment.opened', id, at: 1, payload: { environment: '/p' } } as unknown as CoreEvent
    for (const handler of [...(handlers.get(event.name) ?? [])]) handler(event)
  }
  return { events, emit }
}

const manifest = (id: string, uses: string[] = [], events: string[] = []) => {
  const read = readManifest(probeManifest(id, { uses, activation: { events } }))
  if ('reason' in read) throw new Error(read.issues.join(','))
  return read.manifest
}

describe('hostActivation (erweiterungen/19)', () => {
  it('ein Auslöser startet einmal; was während activate kommt, bekommt der Handler danach genau einmal', async () => {
    const { events, emit } = fakeEvents()
    const activation = hostActivation(events, vi.fn())
    const gate = activation.gatedEvents(['environment.opened'])
    const heard: string[] = []
    let finish = () => {}
    const activate = vi.fn(async () => {
      gate.on('environment.opened', ({ id }) => void heard.push(id))
      await new Promise<void>((done) => (finish = done))
      return true
    })
    activation.add({ key: 'hoerer', manifest: manifest('hoerer', [], ['environment.opened']), activate }, gate)
    emit('b:1')
    emit('b:2')
    expect(heard).toEqual([])
    finish()
    await vi.waitFor(() => expect(heard).toEqual(['b:1', 'b:2']))
    emit('b:3')
    expect(heard).toEqual(['b:1', 'b:2', 'b:3'])
    expect(activate).toHaveBeenCalledOnce()
  })

  it('erst, was er nutzt; scheitert das, startet er nicht und meldet keinen eigenen Fehlschlag', async () => {
    const { events, emit } = fakeEvents()
    const failed = vi.fn()
    const activation = hostActivation(events, failed)
    const order: string[] = []
    const basisGate = activation.gatedEvents([])
    activation.add(
      { key: 'basis', manifest: manifest('basis'), activate: async () => (order.push('basis'), false) },
      basisGate
    )
    const gate = activation.gatedEvents(['environment.opened'])
    const user = vi.fn(async () => (order.push('nutzer'), true))
    activation.add(
      { key: 'nutzer', manifest: manifest('nutzer', ['basis'], ['environment.opened']), activate: user },
      gate
    )
    emit('b:1')
    await vi.waitFor(() => expect(failed).toHaveBeenCalledWith('basis'))
    expect(order).toEqual(['basis'])
    expect(failed).toHaveBeenCalledOnce()
    expect(await activation.activate('nutzer')).toBe(false)
    // Das Tor ist zu: Spätere Ereignisse sammelt es nicht mehr.
    const late = vi.fn()
    gate.on('environment.opened', late)
    emit('b:2')
    expect(late).toHaveBeenCalledOnce()
  })
})
