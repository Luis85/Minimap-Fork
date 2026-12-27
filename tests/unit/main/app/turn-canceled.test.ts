/**
 * Ein bestätigter Abbruch heißt bei jedem Anbieter `canceled` (Rest zu AGENT-34): auch wenn vorher ein Werkzeug verboten
 * war, das Ergebnis gleichzeitig scheiterte oder noch gar nichts begann. Jeder andere Grund hielte den Empfänger bis zur
 * Frist belegt, denn der Turn gilt dann als unklar. Mit den echten Adaptern und der echten Zustellung.
 */
import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { claudeTurns } from '@src/main/adapters/claude-provider/turns'
import { geminiTurns } from '@src/main/adapters/gemini-provider/turns'
import { failure, turnEvents } from '@src/main/adapters/turn-events'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import type { TurnEvent, TurnInput } from '@src/shared/agent-provider'
import { absolutePath, sessionIdFrom } from '@src/shared/brands'
import { agyCalls } from '@tests/fakes/agy-calls'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import { fakeCodexTurnServer } from '@tests/fakes/codex-turn-server'
import { fakeOllamaTurns } from '@tests/fakes/ollama-turns'
import { inboxProviders } from '@tests/fakes/provider-turns'
import { deliveryBench, wait } from '../agent-inbox/delivery-bench.testutil'

const canceled = { kind: 'failure', reason: 'canceled' }
const turnInput = (change: Partial<TurnInput> = {}): TurnInput => ({
  ...{ cwd: absolutePath(process.cwd()), threadId: 'thread', agentId: 'agent', deliveryId: 'delivery', runId: 'run' },
  session: { kind: 'new', id: sessionIdFrom(randomUUID())! },
  prompt: 'Prüfe das.',
  capabilityProfile: 'read-only',
  model: 'qwen3:1.7b',
  deadline: Date.now() + 60_000,
  ...change
})

/** Führt einen Turn zu Ende; `stops` sagt, nach welchem Ereignis der Nutzer stoppt. */
async function run(turns: AgentTurns, stops: (event: TurnEvent) => boolean, stop = new AbortController(), change = {}) {
  const events: TurnEvent[] = []
  for await (const event of turns.startTurn(turnInput(change), stop.signal)) {
    events.push(event)
    if (stops(event)) stop.abort()
  }
  return events
}

describe.each(inboxProviders.filter(({ denies }) => denies))('$provider', ({ bench }) => {
  it('nennt den Stopp nach einem verbotenen Werkzeug canceled, ohne Stopp bleibt es bei der Berechtigung', async () => {
    const { turns, alive } = bench(() => 'permission')
    const stopped = await run(turns, ({ kind }) => kind === 'permission-required')
    expect(stopped).toContainEqual({ kind: 'permission-required' })
    expect(stopped.at(-1)).toMatchObject(canceled)
    expect((await run(turns, () => false)).at(-1)).toMatchObject({ kind: 'failure', reason: 'permission-required' })
    expect(alive()).toBe(0)
  })
})

describe('Der Stopp trifft, bevor der Anbieter beginnt', () => {
  const inbox = { managedMcp: { handle: 'a'.repeat(64) } } as Partial<TurnInput>
  /** Antwortet mit `value`, nachdem der Nutzer gestoppt hat. */
  const after =
    <T>(stop: AbortController, value: T) =>
    async () => {
      stop.abort()
      return value
    }
  const refuses = cliCallsOver(async () => ({ reason: 'failed' }))
  const ready = { available: async () => true, permissions: async () => ({}) }

  it.each<{ name: string; turns(stop: AbortController): AgentTurns; change?: Partial<TurnInput> }>([
    {
      name: 'Codex ohne Programm der Inbox',
      turns: (stop) => fakeCodexTurnServer({ model: () => undefined }).turns({ inboxProgram: after(stop, undefined) }),
      change: inbox
    },
    {
      name: 'Claude ohne Programm der Inbox',
      turns: (stop) => claudeTurns(refuses, { ...ready, managedMcpCommand: after(stop, undefined) }),
      change: inbox
    },
    {
      name: 'Claude nicht verfügbar',
      turns: (stop) => claudeTurns(refuses, { ...ready, available: after(stop, false) })
    },
    {
      name: 'Claude ohne lesbare Rechte',
      turns: (stop) => claudeTurns(refuses, { ...ready, permissions: after(stop, undefined) }),
      change: { capabilityProfile: 'full' }
    },
    {
      name: 'Gemini abgemeldet',
      turns: (stop) =>
        geminiTurns({ calls: agyCalls({}, async () => ({ reason: 'failed' })), access: after(stop, 'signed-out') })
    }
  ])('$name', async ({ turns, change }) => {
    const stop = new AbortController()
    expect((await run(turns(stop), () => false, stop, change)).at(-1)).toEqual(canceled)
    expect(stop.signal.aborted).toBe(true)
    // Ohne Stopp nennt der Anbieter seinen Grund.
    const other = (await run(turns({ abort: () => undefined } as AbortController), () => false, undefined, change)).at(
      -1
    )
    expect(other).toMatchObject({ kind: 'failure' })
    expect(other).not.toMatchObject(canceled)
  })
})

it('lässt ein unklares Ende, eine Antwort und das Ende ohne Stopp, wie sie sind', async () => {
  const result = { kind: 'result', decision: { kind: 'no_reply' } } as const
  const cases = [
    [failure('unclear'), true, failure('unclear')],
    [result, true, result],
    [failure('timeout'), false, failure('timeout')],
    [{ ...failure('too-large'), sessionEnded: true }, true, { ...canceled, sessionEnded: true }]
  ] as const
  for (const [end, stops, expected] of cases) {
    const stop = new AbortController()
    const seen: TurnEvent[] = []
    for await (const event of turnEvents().stream(async () => (stops && stop.abort(), end as TurnEvent), stop.signal))
      seen.push(event)
    expect(seen).toEqual([{ kind: 'started' }, expected])
  }
})

describe('Zustellung über Ollama', () => {
  const [ollama] = inboxProviders.filter(({ provider }) => provider === 'ollama')
  let asked = 0
  const build = deliveryBench({
    ...ollama!,
    bench() {
      const { turns, alive } = fakeOllamaTurns({
        // Erst ein verbotenes Werkzeug, dann antwortet das Modell nicht mehr; der nächste Turn läuft gewöhnlich.
        model: () =>
          [{ calls: [{ name: 'read_file', arguments: { path: '../geheim.txt' } }] }, 'hang' as const][asked++] ?? {
            text: '{"kind":"no_reply"}'
          }
      })
      const named: AgentTurns = {
        startTurn: (input, signal) => turns.startTurn({ ...input, model: 'qwen3:1.7b' }, signal)
      }
      return { turns: named, seen: [], forget: () => undefined, alive }
    }
  } as Parameters<typeof deliveryBench>[0])

  it('gibt den Empfänger nach dem Stopp sofort frei', async () => {
    asked = 0
    const { engine, observe, reaches, cli } = await build([])
    await observe([1])
    await vi.waitFor(() => expect([asked, cli.alive() > 0]).toEqual([2, true]), wait)
    await engine.control({ id: engine.snapshot().deliveries[0]!.id, action: 'stop' })
    await reaches({ status: 'canceled', reason: 'canceled' })
    await observe([1, 2])
    await reaches({ status: 'completed' }, 1)
  })
})
