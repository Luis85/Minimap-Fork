/** Ein beendeter Chat, den Minimap noch weckt, macht von selbst weiter und hält so lange sein Ticket (remote-control/543). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { wakingChats } from '@src/main/device-sessions'
import type { ChatWake } from '@src/main/ports/chat-wakes'
import { ticketClaim } from '@src/shared/workflow/ticket-claim'
import { root } from './computer'
import { wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const HOUR = 60 * 60_000

it('ein beendeter Chat mit Weckzeit startet wieder und gibt sein Ticket bis dahin nicht frei', async () => {
  const { chat, clock, finish, id, item, pass, start, sessions, wakes } = await wokenChat()
  await finish()
  const time = new Date(clock.now() + HOUR).toTimeString().slice(0, 5)
  const on = { time, text: 'Weiter.' }
  expect(await chat().act({ id, sequence: 0, decision: 'daily', on }, () => true)).toEqual({ value: true })
  await item().close()
  const row = sessions.overview.list(root).sessions[0]!
  expect(row).toMatchObject({ status: 'ended', location: 'nowhere' })
  expect(wakingChats(wakes, clock.now())).toEqual([row.id])
  expect(ticketClaim({ sessions: [row.id] }, () => row, wakingChats(wakes, clock.now()))).toEqual({ reason: 'live' })
  start.mockClear()
  await pass(HOUR + 2 * 60_000)
  expect(start).toHaveBeenCalledTimes(1)
})

const since = { environment: root, allowed: true, items: [], news: [], woken: [] }
it.each([
  ['ein Abo', { events: { ...since, items: [{ until: 11 }] } }, true],
  ['ein abgelaufenes Abo', { events: { ...since, items: [{ until: 10 }] } }, false],
  ['eine Wiedervorlage', { events: { ...since, again: { id: 'w', at: 99, reason: '' } } }, true],
  ['die Erlaubnis allein', { events: since }, false]
])('%s', (_, wake, wakes) => {
  const store = { sessions: () => ['chat'], of: () => wake as unknown as ChatWake }
  expect(wakingChats(store, 10)).toEqual(wakes ? ['chat'] : [])
})
