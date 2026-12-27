import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate } from '@src/main/agent-api'
import { counterStream } from '@tests/fakes/agent-stream'
import { follow, U } from '@tests/support/agent-api-example'

async function setup() {
  const screen = { ...follow, id: 'remote.screen', input: v.strictObject({ session: v.string() }) } as const
  const watch = { ...follow, id: 'sessions.watch', wholeProfile: true } as const
  const counters = { screen: counterStream(), watch: counterStream() }
  const state = { broken: false, valid: true, open: true, control: true, start: false }
  const listeners = new Set<() => void>()
  const gate = createAgentApiGate({
    devices: {
      recognize: () => {
        if (state.broken) throw Error()
        return state.valid ? { id: 'telefon', control: state.control, start: state.start } : undefined
      },
      onChange(listener) {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
    },
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) },
    operations: [screen, watch] as const,
    handlers: {
      'remote.screen': { device: true, scope: callerScope, open: async () => counters.screen },
      'sessions.watch': { device: true, scope: callerScope, open: async () => counters.watch }
    }
  })
  const device = gate.forDevice('token', { session: () => U, project: () => undefined, hasWindow: () => state.open })
  async function begin(operation: string, input: object) {
    const answer = await device.subscribe(operation, input)
    if ('reason' in answer) throw Error(answer.reason)
    const stream = answer[Symbol.asyncIterator]()
    expect((await stream.next()).value).toHaveProperty('snapshot')
    return stream
  }
  /** Der Zusammenbau meldet jede Änderung an Kopplung und Fenstern. */
  const report = () => {
    for (const changed of [...listeners]) changed()
  }
  return {
    report,
    screen: await begin(screen.id, { session: 'eins' }),
    watch: await begin(watch.id, {}),
    state,
    counters,
    listeners
  }
}

it('beendet bei Fensterschluss nur den ruhenden Bildschirm und bei Ablauf auch die ruhende Liste', async () => {
  const { screen, watch, state, counters, listeners, report } = await setup()
  state.open = false
  report()
  expect(counters.screen.subscribers()).toBe(0)
  expect(counters.watch.subscribers()).toBe(1)
  expect((await screen.next()).value).toEqual({ reason: 'no-window' })
  state.valid = false
  report()
  expect(counters.watch.subscribers()).toBe(0)
  expect((await watch.next()).value).toEqual({ reason: 'access-revoked' })
  expect(listeners.size).toBe(0)
})

it('lässt einen Strom bei mehr Rechten offen und beendet ihn beim Verlust des ursprünglichen Rechts', async () => {
  const { screen, watch, state, counters, listeners, report } = await setup()
  state.start = true
  report()
  counters.screen.add(1)
  expect((await screen.next()).value).toMatchObject({ change: { added: 1 } })
  await watch.return?.()
  state.control = false
  report()
  expect((await screen.next()).value).toEqual({ reason: 'access-revoked' })
  expect(listeners.size).toBe(0)
})

it('beendet bei einem Wurf in der Nachprüfung alle betroffenen Ströme', async () => {
  const { screen, watch, state, listeners, report } = await setup()
  state.broken = true
  expect(report).not.toThrow()
  for (const stream of [screen, watch]) expect((await stream.next()).value).toEqual({ reason: 'access-revoked' })
  expect(listeners.size).toBe(0)
})
