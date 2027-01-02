/** Minimaps eigene Fragen, hier nach Ereignissen, vom Handy beantworten (remote-control/367): Sie stehen nicht im Verlauf. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { checks, wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

async function asking() {
  const { chat, id, subscribe } = await wokenChat()
  const done = subscribe({ event: checks })
  await vi.waitFor(async () => expect((await chat().read(id))!.requests).toHaveLength(1))
  const { sequence, requests, runId } = (await chat().read(id))!
  const { requestId, actionId } = requests![0]!
  const act = (decision: 'approve' | 'deny', request: string = requestId) =>
    chat().act({ id, sequence, decision, requestId: request, actionId, runId: runId! }, () => true)
  return { act, done }
}

it.each([
  ['approve', { value: { subscription: expect.any(String) } }],
  ['deny', { reason: expect.any(String) }]
] as const)('nimmt %s an', async (decision, outcome) => {
  const { act, done } = await asking()
  expect(await act(decision)).toEqual({ value: true })
  expect(await done).toMatchObject(outcome)
})

it('eine andere Frage als die offene gilt als überholt', async () => {
  const { act } = await asking()
  expect(await act('approve', crypto.randomUUID())).toEqual({ reason: 'changed' })
})
