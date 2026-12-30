/**
 * Die lokale Tür (agenten-zugriff/16): Fassung vor dem Rahmen, Aufrufer aus den Tokens, dasselbe Tor wie am
 * MCP-Endpunkt, Hülle mit Textfassung; über den Ersatz des Ports wie die CLI sie sieht.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  createAgentDoor,
  type AccessRegister,
  type DoorCallerOf,
  type OperationHandlers
} from '@src/main/agent-api'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { AGENT_API_VERSION, defineOperation } from '@src/shared/agent-api/define-operation'
import { doorConnection } from '@src/shared/agent-api/door-connection'
import { doorStopRequest, doorTokenRequest } from '@src/shared/agent-api/door-frames'
import type { TokenDesk } from '@src/main/agent-api/token-desk'
import type { StopRefusal } from '@src/shared/agent-api/own-commands'
import { doorListRequest } from '@src/shared/agent-api/door-list'
import { holds, isAsyncIterable } from '@src/shared/util/async-iterable'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { counterStream } from '@tests/fakes/agent-stream'
import { recordingEvents } from '@tests/fakes/event-sink'
import { clientId, codex, echo, EXAMPLE_OPERATIONS, follow, ownAgent, U } from '@tests/support/agent-api-example'

type Example = typeof EXAMPLE_OPERATIONS

const handlers: OperationHandlers<Example> = {
  'demo.echo': {
    scope: callerScope,
    run: async ({ input }) => ({ ok: true, value: { said: input.text }, text: `sagt ${input.text}` })
  },
  'demo.peek': { scope: async () => ({ reason: 'no-window' }), run: async () => ({ ok: true, value: { width: 1 } }) }
}

function setup(check: AccessRegister['check'] = () => ({ ok: true, level: 'see' })) {
  const callerOf = vi.fn<DoorCallerOf>(({ agentToken, clientToken }) =>
    agentToken === 'mma_gut' ? ownAgent : clientToken === 'mmc_gut' ? codex : { reason: 'no-caller' }
  )
  const gate = createAgentApiGate({ operations: EXAMPLE_OPERATIONS, handlers, access: { check, peek: check } })
  return { door: createAgentDoor({ gate, callerOf }), callerOf, gate }
}

const frame = (over: Record<string, unknown> = {}) => ({
  apiVersion: AGENT_API_VERSION,
  operation: 'demo.echo',
  input: { text: 'hi' },
  tokens: { agent: 'mma_gut' },
  folder: '/anderswo',
  ...over
})

describe('Der Rahmen stop (agenten-zugriff/33, ADR 0059)', () => {
  const refused = (reason: string) => ({ apiVersion: AGENT_API_VERSION, ok: false, reason })

  /** Eine Tür, deren Kern `stop` beantwortet; `answer` spricht für das Tor und den Aufrufer. */
  function stoppable(answer: { ok: true } | { reason: StopRefusal } = { ok: true }) {
    const { gate, callerOf } = setup()
    const stop = vi.fn(async (_signal?: AbortSignal) => answer)
    const asked = vi.spyOn(gate, 'answer')
    return { door: createAgentDoor({ gate, callerOf, stop }), stop, callerOf, asked }
  }

  it('geht ohne Token und am Tor vorbei an den Kern, mit dem Signal des Fragenden', async () => {
    const { door, stop, callerOf, asked } = stoppable()
    const { signal } = new AbortController()
    expect(await door(doorStopRequest(), signal)).toMatchObject({ ok: true, result: { stopping: true } })
    expect(stop).toHaveBeenCalledExactlyOnceWith(signal)
    expect(callerOf).not.toHaveBeenCalled()
    expect(asked).not.toHaveBeenCalled()
  })

  it('nennt, was den Kern hält', async () => {
    expect(await stoppable({ reason: 'session-running' }).door(doorStopRequest())).toEqual(refused('session-running'))
  })

  it('eine normal gestartete App beendet er nie', async () => {
    expect(await setup().door(doorStopRequest())).toEqual(refused('not-served'))
  })

  it.each([
    ['stop ist kein Objekt', { stop: true }],
    ['stop trägt ein Feld', { stop: { force: true } }],
    ['stop neben einem Aufruf', { ...frame(), stop: {} }],
    ['falsches stop neben einem Aufruf', { ...frame(), stop: 1 }],
    ['stop neben list', { ...doorListRequest({}), stop: {} }],
    ['stop mit id', { stop: {}, id: 1 }],
    ['stop mit Tokens', { stop: {}, tokens: { agent: 'mma_gut' } }]
  ])('%s: invalid-input, nie eine Operation und kein Ende', async (_case, over) => {
    const { door, stop, asked } = stoppable()
    expect(await door({ apiVersion: AGENT_API_VERSION, ...over })).toEqual(refused('invalid-input'))
    expect(stop).not.toHaveBeenCalled()
    expect(asked).not.toHaveBeenCalled()
  })

  it('eine andere Hauptnummer ergibt zuerst api-version-mismatch', async () => {
    const { door, stop } = stoppable()
    expect(await door({ apiVersion: '9.0', stop: {} })).toEqual(refused('api-version-mismatch'))
    expect(stop).not.toHaveBeenCalled()
  })

  it('ist keine Operation: Über MCP, HTTP und als Aufruf gibt es ihn nicht', async () => {
    const { door, stop } = stoppable()
    expect(await door(frame({ operation: 'stop' }))).toEqual(refused('unknown-operation'))
    expect(await door(frame({ operation: 'core.stop' }))).toEqual(refused('unknown-operation'))
    // `workflows.stop` hält einen Lauf an (workflow-board/91), `core.stop-recording` beendet eine Leistungsaufzeichnung
    // (remote-control/361), beide nicht den Kern.
    expect(AGENT_OPERATIONS.map(({ id }) => id).filter((id) => id.includes('stop'))).toEqual([
      'core.stop-recording',
      'workflows.stop'
    ])
    expect(stop).not.toHaveBeenCalled()
  })

  it('scheitert die Prüfung, bleibt der Kern', async () => {
    const { gate, callerOf } = setup()
    const door = createAgentDoor({ gate, callerOf, stop: () => Promise.reject(new Error('kaputt')) })
    expect(await door(doorStopRequest())).toEqual(refused('operation-failed'))
  })
})

describe('Der Rahmen token (agenten-zugriff/35, ADR 0059)', () => {
  const refused = (reason: string) => ({ apiVersion: AGENT_API_VERSION, ok: false, reason })

  /** Eine Tür mit einer Verwaltung, die immer dasselbe antwortet. */
  function managed() {
    const { gate, callerOf } = setup()
    const tokens = vi.fn<TokenDesk>(async () => ({ ok: true, value: { tokens: [], server: 'on' } }))
    const asked = vi.spyOn(gate, 'answer')
    return { door: createAgentDoor({ gate, callerOf, tokens }), tokens, callerOf, asked }
  }

  it('geht ohne Token und am Tor vorbei, mit dem Signal des Fragenden, und antwortet ohne Textfassung', async () => {
    const { door, tokens, callerOf, asked } = managed()
    const { signal } = new AbortController()
    expect(await door(doorTokenRequest({ list: {} }), signal)).toEqual({
      apiVersion: AGENT_API_VERSION,
      ok: true,
      result: { tokens: [], server: 'on' }
    })
    expect(tokens).toHaveBeenCalledExactlyOnceWith({ list: {} }, signal)
    expect(callerOf).not.toHaveBeenCalled()
    expect(asked).not.toHaveBeenCalled()
  })

  it.each([
    ['token ist kein Objekt', { token: true }],
    ['ohne Befehl', { token: {} }],
    ['zwei Befehle', { token: { list: {}, revoke: { client: 'c1' } } }],
    ['unbekannter Befehl', { token: { delete: { client: 'c1' } } }],
    ['fremdes Feld', { token: { revoke: { client: 'c1', force: true } } }],
    ['Stufe „Aus“', { token: { grant: { client: 'c1', level: 'off' } } }],
    ['ohne Namen', { token: { create: { folder: '/u' } } }],
    ['neben einem Aufruf', { ...frame(), token: { list: {} } }],
    ['falsch neben einem Aufruf', { ...frame(), token: 1 }],
    ['neben stop', { stop: {}, token: { list: {} } }],
    ['mit id', { token: { list: {} }, id: 1 }],
    ['mit Tokens', { token: { list: {} }, tokens: { agent: 'mma_gut' } }]
  ])('%s: invalid-input, nie eine Operation', async (_case, over) => {
    const { door, tokens, asked } = managed()
    expect(await door({ apiVersion: AGENT_API_VERSION, ...over })).toEqual(refused('invalid-input'))
    expect(tokens).not.toHaveBeenCalled()
    expect(asked).not.toHaveBeenCalled()
  })

  it('ist keine Operation, und eine Tür ohne Verwaltung sagt es', async () => {
    const { door, tokens } = managed()
    expect(await door(frame({ operation: 'token.create' }))).toEqual(refused('unknown-operation'))
    expect(AGENT_OPERATIONS.filter(({ id }) => id.startsWith('token'))).toEqual([])
    expect(tokens).not.toHaveBeenCalled()
    expect(await setup().door(doorTokenRequest({ list: {} }))).toEqual(refused('not-loaded'))
  })
})

describe('Lokale Tür der Agenten-API', () => {
  it('antwortet mit der Hülle und der Textfassung des Handlers', async () => {
    const { door } = setup()
    expect(await door(frame())).toEqual({
      apiVersion: AGENT_API_VERSION,
      ok: true,
      result: { said: 'hi' },
      text: 'sagt hi'
    })
  })

  it('erkennt den Aufrufer an den Tokens, nicht am Ordner', async () => {
    const check = vi.fn<AccessRegister['check']>(() => ({ ok: true, level: 'view' }))
    const { door, callerOf } = setup(check)
    await door(frame({ tokens: { client: 'mmc_gut' } }))
    expect(callerOf).toHaveBeenCalledWith({ agentToken: undefined, clientToken: 'mmc_gut' })
    expect(check).toHaveBeenCalledWith(expect.objectContaining({ caller: codex, environment: codex.environment }))
  })

  it('ohne gültiges Token no-caller', async () => {
    const { door } = setup()
    expect(await door(frame({ tokens: {} }))).toEqual({ apiVersion: AGENT_API_VERSION, ok: false, reason: 'no-caller' })
  })

  it('ein Rahmen, der sich als Fenster ausgibt, bekommt nur den Aufrufer seiner Tokens (agenten-zugriff/43)', async () => {
    const seen: unknown[] = []
    const listening: OperationHandlers<Example> = {
      ...handlers,
      'demo.echo': {
        scope: callerScope,
        run: async ({ caller }) => {
          seen.push(caller.kind)
          return { ok: true, value: { said: '' } }
        }
      }
    }
    const check = vi.fn<AccessRegister['check']>(() => ({ ok: true, level: 'see' }))
    const peek = vi.fn<AccessRegister['peek']>(() => ({ ok: true, level: 'see' }))
    const gate = createAgentApiGate({ operations: EXAMPLE_OPERATIONS, handlers: listening, access: { check, peek } })
    const door = createAgentDoor({ gate, callerOf: setup().callerOf })
    const forged = { kind: 'owner', caller: { kind: 'owner', environment: U }, forWindow: true }
    await door(frame(forged))
    await door(frame({ ...forged, tokens: { client: 'mmc_gut', kind: 'owner' } }))
    expect(await door(frame({ ...forged, tokens: { agent: 'owner' } }))).toMatchObject({ reason: 'no-caller' })
    expect(await door(frame({ ...forged, tokens: {} }))).toMatchObject({ reason: 'no-caller' })
    expect(seen).toEqual(['minimap-agent', 'external'])
    expect(check).toHaveBeenCalledTimes(2)
    expect(peek.mock.calls).toEqual(check.mock.calls)
  })

  it('eine andere Hauptnummer ergibt api-version-mismatch, auch wenn der Rest nicht passt', async () => {
    const { door } = setup()
    expect(await door({ apiVersion: '2.0', operation: 7 })).toEqual({
      apiVersion: AGENT_API_VERSION,
      ok: false,
      reason: 'api-version-mismatch'
    })
    expect(await door(frame({ apiVersion: 'eins' }))).toMatchObject({ reason: 'api-version-mismatch' })
  })

  it('eine neuere Nebennummer geht durch', async () => {
    const { door } = setup()
    expect(await door(frame({ apiVersion: '1.999' }))).toMatchObject({ ok: true })
  })

  it('kein Rahmen oder ein kaputter ergibt invalid-input', async () => {
    const { door } = setup()
    for (const broken of [undefined, 'text', {}, frame({ tokens: 'x' })]) {
      expect(await door(broken)).toEqual({ apiVersion: AGENT_API_VERSION, ok: false, reason: 'invalid-input' })
    }
  })

  it('reicht die Gründe des Tors weiter: unbekannte Operation, Eingabe, Zugriff, Fach', async () => {
    const { door } = setup(() => ({ reason: 'access-pending', askable: true }))
    expect(await door(frame({ operation: 'demo.weg' }))).toMatchObject({ reason: 'unknown-operation' })
    expect(await door(frame({ input: { text: 1 } }))).toMatchObject({ reason: 'invalid-input' })
    expect(await door(frame())).toMatchObject({ reason: 'access-pending' })
    expect(await door(frame({ operation: 'demo.peek', input: {} }))).toMatchObject({ reason: 'access-pending' })
    const granted = setup(() => ({ ok: true, level: 'see' }))
    expect(await granted.door(frame({ operation: 'demo.peek', input: {} }))).toMatchObject({ reason: 'no-window' })
  })

  it('wirft nie: ein Wurf der Erkennung wird operation-failed', async () => {
    const gate = createAgentApiGate({
      operations: EXAMPLE_OPERATIONS,
      handlers,
      access: { check: () => ({ ok: true, level: 'see' }), peek: () => ({ ok: true, level: 'see' }) }
    })
    const door = createAgentDoor({
      gate,
      callerOf: () => {
        throw new Error('kaputt')
      }
    })
    expect(await door(frame())).toMatchObject({ ok: false, reason: 'operation-failed' })
  })

  it('kein Token steht in einer Antwort', async () => {
    const { door } = setup(() => ({ reason: 'no-access', askable: false }))
    expect(JSON.stringify(await door(frame()))).not.toContain('mma_gut')
  })

  describe('mit einem wartenden Handler (agenten-zugriff/30)', () => {
    const wait = defineOperation({
      ...echo,
      id: 'demo.wait',
      longestWaitMs: 30_000,
      publishedInput: { type: 'object' }
    })
    const signals: AbortSignal[] = []
    /** Der Handler wartet die volle Zeit oder bis zum Abbruch. */
    async function waitingDoor() {
      const gate = createAgentApiGate({
        operations: [wait] as const,
        handlers: {
          'demo.wait': {
            scope: callerScope,
            run: async ({ input, signal }) => {
              signals.push(signal)
              await new Promise<void>((done) => {
                const timer = setTimeout(done, wait.longestWaitMs)
                signal.addEventListener('abort', () => (clearTimeout(timer), done()), { once: true })
              })
              return { ok: true, value: { said: input.text } }
            }
          }
        },
        access: { check: () => ({ ok: true, level: 'see' }), peek: () => ({ ok: true, level: 'see' }) }
      })
      const pair = memoryAgentDoor()
      await pair.host.open(createAgentDoor({ gate, callerOf: () => ownAgent }))
      return pair.client
    }
    beforeEach(() => {
      signals.length = 0
      vi.useFakeTimers()
    })
    afterEach(() => void vi.useRealTimers())

    it('schließt der Client die Verbindung, bricht der Aufruf ab', async () => {
      const client = await waitingDoor()
      const leaving = new AbortController()
      const asked = client.ask(frame({ operation: 'demo.wait' }), { signal: leaving.signal, longestWaitMs: 30_000 })
      await vi.advanceTimersByTimeAsync(1_000)
      expect(signals.map((signal) => signal.aborted)).toEqual([false])
      leaving.abort()
      await expect(asked).resolves.toEqual({ reason: 'no-answer' })
      expect(signals.map((signal) => signal.aborted)).toEqual([true])
    })

    it('eine volle Wartezeit kommt als Antwort an, nicht als no-answer', async () => {
      const client = await waitingDoor()
      const { longestWaitMs } = wait
      const asked = client.ask(frame({ operation: 'demo.wait' }), { longestWaitMs })
      await vi.advanceTimersByTimeAsync(30_000)
      await expect(asked).resolves.toMatchObject({ reply: { ok: true, result: { said: 'hi' } } })
    })

    it('auch mit eigenem veröffentlichtem Schema prüft das Valibot-Schema die Eingabe', async () => {
      const client = await waitingDoor()
      expect(await client.ask(frame({ operation: 'demo.wait', input: { text: 1 } }))).toMatchObject({
        reply: { ok: false, reason: 'invalid-input', detail: { path: '/text', rule: 'wrong_type' } }
      })
      expect(signals).toEqual([])
    })
  })

  describe('ein Strom (agenten-zugriff/38)', () => {
    async function streamingDoor() {
      const source = counterStream()
      const clock = { now: 0, fire: () => {} }
      const access = createAccessRegister({
        now: () => clock.now,
        timer: (_ms, done) => ((clock.fire = done), { dispose() {} }),
        events: recordingEvents('t'),
        platform: 'posix',
        preGranted: () => ({})
      })
      access.grant({ kind: 'client', clientId }, U, 'see', '15m')
      const gate = createAgentApiGate({
        operations: [echo, follow] as const,
        handlers: {
          'demo.echo': handlers['demo.echo'],
          'demo.follow': { scope: callerScope, open: async () => source }
        },
        access
      })
      const door = createAgentDoor({ gate, callerOf: () => codex })
      const pair = memoryAgentDoor()
      await pair.host.open(door)
      return { access, client: pair.client, clock, door, gate, source }
    }
    const following = (over: Record<string, unknown> = {}) => frame({ operation: 'demo.follow', input: {}, ...over })
    const reply = (result: object) => ({ reply: { apiVersion: AGENT_API_VERSION, ok: true, result, id: 1 } })
    const refused = (reason: string) => ({ reply: { apiVersion: AGENT_API_VERSION, ok: false, reason, id: 1 } })

    it('zuerst die Momentaufnahme, dann die Änderungen; beim Abbestellen bleibt kein Abonnent', async () => {
      const { client, source } = await streamingDoor()
      const leaving = new AbortController()
      const lines = client.subscribe(following(), { signal: leaving.signal })[Symbol.asyncIterator]()
      expect((await lines.next()).value).toEqual(reply({ seq: 0, snapshot: { count: 0 } }))
      source.add(2)
      expect((await lines.next()).value).toEqual(reply({ seq: 1, change: { added: 2 } }))
      expect(source.subscribers()).toBe(1)
      // Ein Aufruf daneben kommt sofort dran.
      expect(await client.ask(frame())).toMatchObject({ reply: { ok: true, result: { said: 'hi' } } })
      leaving.abort()
      expect((await lines.next()).done).toBe(true)
      expect(source.subscribers()).toBe(0)
    })

    it('die Frist der Erteilung beendet ihn mit genau einer letzten Zeile', async () => {
      const { access, client, clock, source } = await streamingDoor()
      const lines = client.subscribe(following())[Symbol.asyncIterator]()
      await lines.next()
      source.add(1)
      clock.now = 15 * 60_000
      clock.fire()
      source.add(1)
      expect((await lines.next()).value).toEqual(refused('access-expired'))
      expect((await lines.next()).done).toBe(true)
      expect(source.subscribers()).toBe(0)
      expect(access.current()).toEqual([])
    })

    it('eine Zeile, die auf Platz wartet, gilt nach dem Widerruf nicht mehr; die letzte schon (STROM-5)', async () => {
      const { access, door, source } = await streamingDoor()
      const replies = await doorConnection(door).receive({ ...following(), id: 1 })
      if (!isAsyncIterable<object>(replies)) throw new Error('kein Strom')
      const lines = replies[Symbol.asyncIterator]()
      await lines.next()
      source.add(1)
      expect((await lines.next()).value).toMatchObject({ id: 1, result: { change: { added: 1 } } })
      expect(holds(replies)).toBe(true)
      access.revoke({ kind: 'client', clientId }, U)
      expect(holds(replies)).toBe(false)
      expect((await lines.next()).value).toMatchObject({ id: 1, reason: 'access-revoked' })
      expect(holds(replies)).toBe(true)
    })

    it('ohne id invalid-input, bevor das Tor etwas prüft; an einem Tor ohne Ströme unknown-operation', async () => {
      const { door, gate, source } = await streamingDoor()
      const answer = { apiVersion: AGENT_API_VERSION, ok: false }
      expect(await door(following({ input: 'kaputt' }))).toEqual({ ...answer, reason: 'invalid-input' })
      expect(source.subscribers()).toBe(0)
      const { subscribe: _subscribe, ...callsOnly } = gate
      const older = createAgentDoor({ gate: callsOnly, callerOf: () => codex })
      expect(await older(following({ id: 1 }))).toEqual({ ...answer, reason: 'unknown-operation' })
    })

    it('eine Ablehnung beim Abonnieren ist die einzige Zeile, mit Einzelheit', async () => {
      const { client } = await streamingDoor()
      const all: unknown[] = []
      for await (const one of client.subscribe(following({ input: { window: 1 } }))) all.push(one)
      expect(all).toEqual([
        { reply: { ...refused('invalid-input').reply, detail: { path: '/window', rule: 'wrong_type' } } }
      ])
    })

    it('die Liste der Operationen nennt ihn', async () => {
      const { client } = await streamingDoor()
      expect(await client.ask(doorListRequest({}))).toMatchObject({
        reply: { result: { operations: ['demo.echo', 'demo.follow'] } }
      })
    })
  })

  it('über den Port: die CLI bekommt dieselbe Antwort', async () => {
    const { door } = setup()
    const pair = memoryAgentDoor()
    await pair.host.open(door)
    expect(await pair.client.ask(frame())).toEqual({
      reply: { apiVersion: AGENT_API_VERSION, ok: true, result: { said: 'hi' }, text: 'sagt hi' }
    })
  })
})
