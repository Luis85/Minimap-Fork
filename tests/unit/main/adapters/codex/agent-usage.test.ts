/** Was ein Agenten-Turn von Codex verbraucht: jeder Modellaufruf genau einmal (remote-control/257). */
import { expect, it } from 'vitest'
import type { TurnEvent, TurnInput } from '@src/shared/agent-provider'
import { absolutePath, sessionIdFrom } from '@src/shared/brands'
import { decides, fakeCodexTurnServer } from '@tests/fakes/codex-turn-server'

const order: TurnInput = {
  cwd: absolutePath('C:/Repo/Projekt'),
  threadId: 'thread',
  agentId: 'agent',
  deliveryId: 'delivery',
  runId: 'run',
  session: { kind: 'new', id: sessionIdFrom('00000000-0000-4000-8000-000000000001')! },
  prompt: 'Prüfe das.',
  capabilityProfile: 'read-only',
  deadline: Date.now() + 60_000
}

it('zählt jeden Modellaufruf des Auftrags einmal, auch wenn Codex seinen Stand noch einmal schickt', async () => {
  const report = (last: number, total: number) => ({
    tokenUsage: {
      last: { inputTokens: last, outputTokens: 1 },
      total: { inputTokens: total, outputTokens: total / 100 }
    }
  })
  const server = fakeCodexTurnServer({
    model: (turn) => {
      // Der Thread hatte schon 5000; der zweite Aufruf ist genauso groß wie der erste.
      for (const usage of [
        report(100, 5100),
        report(100, 5100),
        report(100, 5200),
        report(300, 5500),
        report(300, 5500)
      ])
        turn.notify('thread/tokenUsage/updated', usage)
      return decides({ kind: 'no_reply' })(turn)
    }
  })
  const events: TurnEvent[] = []
  for await (const event of server.turns().startTurn(order, new AbortController().signal)) events.push(event)
  // Der Testserver meldet zum Schluss selbst noch einen Aufruf mit 10 und 2.
  expect(events.filter(({ kind }) => kind === 'usage')).toEqual([
    { kind: 'usage', inputTokens: 100 + 100 + 300 + 10, outputTokens: 1 + 1 + 1 + 2 }
  ])
})
