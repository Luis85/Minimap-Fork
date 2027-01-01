/** Ein beendeter Chat, den Minimap noch weckt, macht von selbst weiter; sein Ticket hält er dabei (remote-control/543). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ticketClaim } from '@src/shared/workflow/ticket-claim'
import { root } from './computer'
import { wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const HOUR = 60 * 60_000

it('ein beendeter Chat mit Weckzeit startet wieder und gibt sein Ticket bis dahin nicht frei', async () => {
  const { chat, clock, finish, id, item, pass, start, sessions } = await wokenChat()
  await finish()
  const time = new Date(clock.now() + HOUR).toTimeString().slice(0, 5)
  const on = { time, text: 'Weiter.' }
  expect(await chat().act({ id, sequence: 0, decision: 'daily', on }, () => true)).toEqual({ value: true })
  await item().close()
  const row = sessions.overview.list(root).sessions[0]!
  expect(row).toMatchObject({ status: 'ended', location: 'nowhere' })
  const claim = ticketClaim({ sessions: [row.id] }, () => row)
  start.mockClear()
  await pass(HOUR + 2 * 60_000)
  expect(start).toHaveBeenCalledTimes(1)
  expect(claim).toBeDefined()
})
