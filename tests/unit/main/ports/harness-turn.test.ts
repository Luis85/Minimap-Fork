import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { harnessTurn } from '@src/main/ports/harness-turn'
import { turnInputSchema, type TurnEvent } from '@src/shared/agent-provider'

const input = v.parse(turnInputSchema, {
  cwd: '/repo',
  threadId: 'thread',
  agentId: 'agent',
  deliveryId: 'delivery',
  runId: 'run',
  session: { kind: 'new', id: '0b2bcfa8-161a-4896-ae95-df56a14b722f' },
  prompt: 'Prüfe das.',
  capabilityProfile: 'read-only',
  deadline: 1000
})

const usage = (inputTokens: number, outputTokens: number): TurnEvent => ({ kind: 'usage', inputTokens, outputTokens })
const done: TurnEvent = { kind: 'result', decision: { kind: 'no_reply' } }

async function run(provider: string, ...events: TurnEvent[]) {
  const turns = {
    async *startTurn() {
      yield* events
    }
  }
  const finish = vi.fn()
  const stream = harnessTurn(turns, input, new AbortController().signal, {
    begin: () => finish,
    provider,
    source: 'inbox'
  })
  const seen: TurnEvent[] = []
  for await (const event of stream) seen.push(event)
  expect(seen).toEqual(events)
  return finish.mock.calls
}

it.each(['claude', 'codex'])('übernimmt bei %s nur die beiden Zähler, keine Werkzeugausgabe', async (provider) => {
  const output = 'Werkzeugausgabe: TOKEN=vertraulich'
  const measured = { ...usage(12, 4), output }
  expect(await run(provider, { kind: 'text-delta', text: output }, measured, done)).toEqual([
    ['exited', { inputTokens: 12, outputTokens: 4 }]
  ])
})

it('zählt bei Gemini den Zwischenstand nicht zusätzlich zur Abschlussmeldung', async () => {
  expect(await run('gemini', usage(2, 1), usage(12, 4), done)).toEqual([
    ['exited', { inputTokens: 12, outputTokens: 4 }]
  ])
})

it('addiert bei Ollama die eigene Anfrage zur Entscheidung auch bei ungültiger Antwort', async () => {
  const result = await run('ollama', usage(12, 4), usage(5, 2), { kind: 'failure', reason: 'invalid-result' })
  expect(result).toEqual([['failed', { inputTokens: 17, outputTokens: 6 }]])
})

it('unterscheidet unbekannten Verbrauch von gemeldeten Nullen', async () => {
  expect(await run('claude', done)).toEqual([['exited']])
  expect(await run('claude', usage(0, 0), done)).toEqual([['exited', { inputTokens: 0, outputTokens: 0 }]])
})

it('meldet weder ungültige Zähler noch ungenaue Summen als Verbrauch', async () => {
  expect(await run('ollama', usage(4, 2), usage(-1, 3), done)).toEqual([['failed']])
  expect(await run('ollama', usage(Number.MAX_SAFE_INTEGER, 2), usage(1, 3), done)).toEqual([['exited']])
})

it('hält die erreichte Grenze vom Ergebnis und vom Verbrauch getrennt', async () => {
  expect(await run('claude', { kind: 'failure', reason: 'timeout' })).toEqual([['failed', undefined, 'time']])
  expect(await run('ollama', usage(2, 1), { kind: 'failure', reason: 'failed', reached: 'steps' })).toEqual([
    ['failed', { inputTokens: 2, outputTokens: 1 }, 'steps']
  ])
})

it('übernimmt nur bestätigte Einzelwerte und Kosten des Claude-Abschlusses', async () => {
  const values = { inputTokens: 0, costUSD: 0.12 }
  expect(await run('claude', { kind: 'usage', ...values }, done)).toStrictEqual([['exited', values]])
  expect(await run('claude', { kind: 'usage', costUSD: 0 }, done)).toStrictEqual([['exited', { costUSD: 0 }]])
  expect(await run('claude', { kind: 'usage' }, done)).toEqual([['failed']])
})
