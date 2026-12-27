import { expect, it, vi } from 'vitest'
import { watchTurn } from '@src/main/adapters/codex/agent-watch'
import type { TurnEvent } from '@src/shared/agent-provider'

function reported(...measurements: unknown[]) {
  const events: TurnEvent[] = []
  const watch = watchTurn({ emit: (event) => events.push(event), text: vi.fn() }, Date.now, { shell: false })
  const threadId = 'thread'
  watch.follow(threadId, { send: vi.fn(), call: vi.fn() }, undefined)
  const method = 'thread/tokenUsage/updated'
  watch.observe({ method, params: { threadId: 'other', tokenUsage: null } })
  for (const last of measurements) watch.observe({ method, params: { threadId, tokenUsage: { last } } })
  const item = { type: 'agentMessage', text: '{"kind":"no_reply"}' }
  watch.observe({ method: 'item/completed', params: { threadId, item } })
  watch.observe({ method: 'turn/completed', params: { threadId, turn: { id: 'turn', status: 'completed' } } })
  expect(watch.outcome()?.kind).toBe('result')
  return events
}

const zero = { inputTokens: 0, outputTokens: 0 }
const first = { inputTokens: 12, outputTokens: 5 }

it('unterscheidet ausdrücklich gemeldete Nullen von fehlenden Messungen', () => {
  expect(reported()).toEqual([])
  expect(reported(zero)).toEqual([{ kind: 'usage', ...zero }])
})

it('summiert nur die Messungen des eigenen Threads', () => {
  expect(reported(first, zero, first)).toEqual([{ kind: 'usage', inputTokens: 24, outputTokens: 10 }])
})

it('meldet keine Teilsumme bei einer Lücke oder bei Überlauf', () => {
  expect(reported({ inputTokens: 4 }, first)).toEqual([])
  expect(reported(first, { outputTokens: 1 })).toEqual([])
  expect(reported(first, { inputTokens: Number.MAX_SAFE_INTEGER, outputTokens: 1 })).toEqual([])
})
