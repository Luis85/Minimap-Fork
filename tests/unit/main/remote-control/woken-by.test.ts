/** Was am Auftrag einer Weckung steht (remote-control/233): der Anlass, nie aus dem Text erraten. */
import * as v from 'valibot'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { APART_MS } from '@src/main/device-sessions/wake-limits'
import { storedConversation } from '@src/shared/contract/native'
import { checks, plan, pull, wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const passed = { ...pull, result: 'passed' }
const on372 = { event: checks, where: { number: '372' } }
const CHECKS = { by: 'event', event: checks, number: '372' }

async function chat() {
  const made = await wokenChat()
  return {
    ...made,
    turns: () => made.item().entry.conversation.history,
    shown: async () =>
      (await made.chat().read(made.id))!.history!.entries.filter(
        (entry) => entry.kind === 'message' && entry.role === 'user'
      )
  }
}

it('nennt jeden Anlass einer Weckung einmal, am Handy wie im gespeicherten Auftrag', async () => {
  const { subscribed, publish, write, finish, turns, shown, prompts, item } = await chat()
  await subscribed(on372, { file: plan })
  publish(checks, passed)
  publish(checks, passed)
  write('zwei')
  await finish()
  const woken = [CHECKS, { by: 'file', file: plan }]
  expect(turns().map((turn) => turn.woken)).toEqual([undefined, woken])
  expect((await shown()).at(-1)).toMatchObject({ role: 'user', text: prompts()[0], woken })
  // Nach einem Neustart steht dasselbe da; ein unlesbarer Anlass macht den Verlauf nicht unlesbar.
  const kept = JSON.parse(JSON.stringify(item().entry.conversation))
  expect(v.parse(storedConversation, kept).history[1]!.woken).toEqual(woken)
  kept.history[1].woken = [{ by: 'mond' }]
  expect(v.parse(storedConversation, kept).history[1]).not.toHaveProperty('woken.0')
})

it('hält denselben Text eines Menschen für eine gewöhnliche Nachricht', async () => {
  const { subscribed, publish, finish, pass, send, prompts, turns, shown } = await chat()
  await subscribed(on372)
  await finish()
  publish(checks, passed)
  await pass()
  await finish()
  await send(prompts()[0]!)
  expect(turns().at(-1)).not.toHaveProperty('woken')
  expect((await shown()).at(-1)).not.toHaveProperty('woken')
  expect(turns().at(-1)!.prompt).toBe(turns().at(-2)!.prompt)
})

it('nennt Uhrzeit, Wiedervorlage und die Datei des Menschen', async () => {
  const { agent, mine, decide, finish, pass, write, turns, clock, id, chat: computer } = await chat()
  const act = (order: object) => computer().act({ id, sequence: 0, ...order } as never, () => true)
  const asked = agent.schedule({ ...mine, minutes: 30, reason: 'Migration ansehen' })
  await decide('approve')
  await asked
  await finish()
  await act({ decision: 'wake', on: { file: plan, text: 'Sieh nach.' } })
  const at = new Date(clock.now() + 30 * 60_000)
  const time = [at.getHours(), at.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  await act({ decision: 'daily', on: { time, text: 'Plane den Tag.' } })
  write('zwei')
  await pass()
  expect(turns().at(-1)!.woken).toEqual([{ by: 'file', file: plan }])
  await finish()
  await pass(31 * 60_000 + APART_MS)
  await finish()
  const later = turns()
    .slice(2)
    .flatMap(({ woken = [] }) => woken)
  expect(later).toEqual(
    expect.arrayContaining([
      { by: 'daily', time },
      { by: 'again', reason: 'Migration ansehen' }
    ])
  )
  expect(later).toHaveLength(2)
})
