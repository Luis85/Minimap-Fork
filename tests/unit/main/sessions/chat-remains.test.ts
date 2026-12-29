/** Was außerhalb eines gelöschten Chats zu ihm gehört, geht Schritt für Schritt (remote-control/382). */
import { expect, it, vi } from 'vitest'
import type { NativeAgentProvider } from '@src/main/ports/native-agent-provider'
import type { GoneThread } from '@src/main/ports/session-remains'
import { chatRemains } from '@src/main/sessions/chat-remains'
import { sid } from '@tests/fakes/session-id'

const [first, second] = [sid('eins'), sid('zwei')]
const thread = { providerId: 'codex', threadId: 'faden' } as GoneThread
const chats = new Map([
  [first, thread],
  [second, undefined]
])
const provider = (forget?: NativeAgentProvider['forget']) => ({ forget }) as unknown as NativeAgentProvider

it('nennt die Schritte in ihrer Reihenfolge und jedem alle Gelöschten', async () => {
  const order: string[] = []
  const step = (name: string) => ({ name, clear: vi.fn(() => (order.push(name), true)) })
  const steps = [step('Wecken'), step('Nachrichten'), step('Rest')]
  const forget = vi.fn(async () => true)
  const register = { forget: vi.fn(() => true) }
  const clear = chatRemains({ remains: steps, register, providerFor: () => provider(forget) })
  expect(await clear(chats, 'first')).toEqual([])
  expect(order).toEqual(['Wecken', 'Nachrichten', 'Rest'])
  for (const one of steps) expect(one.clear).toHaveBeenCalledExactlyOnceWith(new Set([first, second]))
  expect(register.forget.mock.calls).toEqual([[first], [second]])
  // Ohne bekanntes Gespräch gibt es beim Anbieter nichts zu vergessen.
  expect(forget).toHaveBeenCalledExactlyOnceWith(first, 'faden')
})

it('nennt, was scheiterte, und lässt alles andere trotzdem geschehen', async () => {
  const last = vi.fn(() => true)
  const forgotten: string[] = []
  const clear = chatRemains({
    remains: [
      { name: 'verweigert', clear: () => false },
      {
        name: 'wirft',
        clear() {
          throw new Error('voll')
        }
      },
      { name: 'bricht ab', clear: () => Promise.reject(new Error('fort')) },
      { name: 'letzter', clear: last }
    ],
    register: { forget: (id) => (forgotten.push(id), id !== first) },
    providerFor: () => provider(async () => false)
  })
  expect(await clear(chats, 'first')).toEqual(['verweigert', 'wirft', 'bricht ab', 'session-register', 'provider'])
  expect(last).toHaveBeenCalledOnce()
  expect(forgotten).toEqual([first, second])
})

it('ohne Anbieter oder ohne sein Vergessen ist nichts offen', async () => {
  for (const found of [undefined, provider()])
    expect(await chatRemains({ remains: [], register: undefined, providerFor: () => found })(chats, 'first')).toEqual(
      []
    )
})

it('wartet mit dem, was erst nach dem alten Bestand gehen darf, und lässt dann alles andere in Ruhe', async () => {
  const order: string[] = []
  const step = (name: string) => ({ name, clear: () => (order.push(name), true) })
  const register = { forget: vi.fn(() => true) }
  const remains = [{ ...step('Wahl'), afterOld: true as const }, step('Wecken')]
  const clear = chatRemains({ remains, register, providerFor: () => undefined })
  await clear(chats, 'first')
  expect(order).toEqual(['Wecken'])
  await clear(chats, 'last')
  expect(order).toEqual(['Wecken', 'Wahl'])
  expect(register.forget).toHaveBeenCalledTimes(2)
})
