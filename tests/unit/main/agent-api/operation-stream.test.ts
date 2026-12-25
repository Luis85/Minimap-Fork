/**
 * Ströme am Tor (agenten-zugriff/38): Momentaufnahme und Folge, Rückstand mit `missed`, und jedes Ende, das der
 * Aufrufer nicht selbst wählt, mit dem echten Register, den echten Tokens und den echten Kern-Erweiterungen.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import {
  callerOfTokens,
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  createClientTokens,
  createContributedOperations,
  createSessionTokens,
  type AnyOperationHandler,
  type OperationHandlers,
  type RecognizedCaller,
  type StreamElement,
  type StreamHandler
} from '@src/main/agent-api'
import { SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import type { AccessHolder } from '@src/shared/agent-api/caller'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { MCP_REPLY_MAX_BYTES } from '@src/shared/mcp/tool-content'
import { holds } from '@src/shared/util/async-iterable'
import { counterStream } from '@tests/fakes/agent-stream'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { recordingEvents } from '@tests/fakes/event-sink'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { clientId, codex, echo, follow, owner, ownAgent, U } from '@tests/support/agent-api-example'

const client: AccessHolder = { kind: 'client', clientId }
const OPERATIONS = [echo, follow] as const
const MINUTE = 60_000

/** Tor, Register mit Zeitgeber von Hand und Quelle; `late` lässt den Zeitgeber aus, die Uhr läuft trotzdem. */
function world({
  bufferBytes,
  over = {},
  contributed = false
}: { bufferBytes?: number; over?: Partial<StreamHandler<typeof follow>>; contributed?: boolean } = {}) {
  const clock = { now: 1_000 }
  const timers: { at: number; done: () => void }[] = []
  const events = recordingEvents('t', () => clock.now)
  const access = createAccessRegister({
    now: () => clock.now,
    timer(ms, done) {
      const timer = { at: clock.now + ms, done }
      timers.push(timer)
      return { dispose: () => void timers.splice(timers.indexOf(timer), 1) }
    },
    events,
    platform: 'posix',
    preGranted: () => ({})
  })
  const source = counterStream()
  const open = vi.fn<StreamHandler<typeof follow>['open']>(async () => source)
  const handler: StreamHandler<typeof follow> = { scope: callerScope, open, ...over }
  const extension = createContributedOperations(contributed ? [follow] : [])
  const running = contributed
    ? extension.add({ handlers: { 'demo.follow': handler as AnyOperationHandler } })
    : undefined
  const echoed = { scope: callerScope, run: async () => ({ ok: true, value: { said: '' } }) as const }
  const handlers: OperationHandlers<typeof OPERATIONS> = { 'demo.echo': echoed, 'demo.follow': handler }
  const options = {
    access,
    contributed: extension,
    ...(bufferBytes !== undefined && { streamBufferBytes: bufferBytes })
  }
  const gate = contributed
    ? createAgentApiGate({ operations: [echo] as const, handlers: { 'demo.echo': echoed }, ...options })
    : createAgentApiGate({ operations: OPERATIONS, handlers, ...options })
  const subscribe = (caller: RecognizedCaller = codex, signal?: AbortSignal) =>
    gate.subscribe({ operation: 'demo.follow', caller, input: {}, folder: U, signal })
  return {
    ...{ access, clock, events, gate, open, running, source, subscribe },
    /** Die Uhr läuft weiter, fällige Zeitgeber feuern. */
    advance(ms: number) {
      clock.now += ms
      for (const timer of timers.filter(({ at }) => at <= clock.now)) timer.done()
    }
  }
}

/** Ein Leser, der einzeln abruft; `rest` liest bis zum Ende. */
async function reading(subscribed: ReturnType<ReturnType<typeof world>['subscribe']>) {
  const stream = await subscribed
  if ('reason' in stream) throw new Error(stream.reason)
  const lines = stream[Symbol.asyncIterator]()
  const next = async (): Promise<StreamElement | undefined> => {
    const { done, value } = await lines.next()
    return done ? undefined : value
  }
  return {
    next,
    leave: () => lines.return?.(),
    async rest() {
      const all: StreamElement[] = []
      for (let one = await next(); one; one = await next()) all.push(one)
      return all
    }
  }
}

function granted(options?: Parameters<typeof world>[0]) {
  const given = world(options)
  given.access.grant(client, U, 'see', '15m')
  return given
}

describe('Momentaufnahme und Folge', () => {
  it('zuerst der Stand mit seq, dann die Änderungen in Folge; Änderungen vor dem ersten Abruf stehen schon im Stand', async () => {
    const { source, subscribe } = granted()
    source.add(5)
    const { next } = await reading(subscribe())
    expect(source.subscribers()).toBe(1)
    source.add(1)
    expect(await next()).toEqual({ seq: 2, snapshot: { count: 6 } })
    source.add(2)
    source.add(3, 'drei')
    expect(await next()).toEqual({ seq: 3, change: { added: 2 } })
    expect(await next()).toEqual({ seq: 4, change: { added: 3, note: 'drei' } })
    const waiting = next()
    source.add(4)
    expect(await waiting).toEqual({ seq: 5, change: { added: 4 } })
  })

  it('eine Änderung, während die Momentaufnahme gelesen wird, kommt danach, genau einmal', async () => {
    const { source, subscribe } = granted()
    const { next } = await reading(subscribe())
    const held = deferred<void>()
    source.reading = held.promise
    const first = next()
    await vi.waitFor(() => expect(source.reads()).toBe(1))
    source.add(1)
    held.resolve()
    expect(await first).toEqual({ seq: 0, snapshot: { count: 0 } })
    expect(await next()).toEqual({ seq: 1, change: { added: 1 } })
  })

  it('was die Momentaufnahme schon enthält, fällt aus der Folge', async () => {
    const source = counterStream()
    const { subscribe } = granted({
      over: {
        open: async () => ({
          subscribe: source.subscribe,
          // Der Stand entsteht erst nach der Anmeldung, und zwei Änderungen fallen dazwischen.
          snapshot() {
            source.add(1)
            source.add(1)
            return source.snapshot()
          }
        })
      }
    })
    const { next } = await reading(subscribe())
    expect(await next()).toEqual({ seq: 2, snapshot: { count: 2 } })
    source.add(7)
    expect(await next()).toEqual({ seq: 3, change: { added: 7 } })
  })
})

describe('Rückstand', () => {
  it('läuft der Puffer über, kommt statt der Lücke missed mit einem neuen Stand, erst beim Abruf gelesen', async () => {
    const { source, subscribe } = granted({ bufferBytes: 100 })
    const { next } = await reading(subscribe())
    await next()
    for (let step = 0; step < 50; step += 1) source.add(1)
    expect(source.reads()).toBe(1)
    source.add(1)
    expect(await next()).toEqual({ seq: 51, missed: true, snapshot: { count: 51 } })
    source.add(1)
    expect(await next()).toEqual({ seq: 52, change: { added: 1 } })
  })

  it('läuft er über, während die Momentaufnahme gelesen wird, folgt gleich noch eine', async () => {
    const { source, subscribe } = granted({ bufferBytes: 100 })
    const { next } = await reading(subscribe())
    const held = deferred<void>()
    source.reading = held.promise
    const first = next()
    await vi.waitFor(() => expect(source.reads()).toBe(1))
    for (let step = 0; step < 50; step += 1) source.add(1)
    held.resolve()
    expect(await first).toEqual({ seq: 0, snapshot: { count: 0 } })
    expect(await next()).toEqual({ seq: 50, missed: true, snapshot: { count: 50 } })
  })

  it('eine Änderung über dem Puffer zählt als Rückstand', async () => {
    const { source, subscribe } = granted({ bufferBytes: 1_000 })
    const { next } = await reading(subscribe())
    await next()
    source.add(1, 'x'.repeat(2_000))
    expect(await next()).toMatchObject({ missed: true, snapshot: { count: 1 } })
  })

  it('ein Stand über der Grenze einer Antwort beendet den Strom mit reply-too-large', async () => {
    const { access } = granted()
    const wide = defineOperation({ ...follow, snapshot: v.object({ pad: v.string() }) })
    const dispose = vi.fn()
    const gate = createAgentApiGate({
      operations: [wide] as const,
      handlers: {
        'demo.follow': {
          scope: callerScope,
          open: async () => ({
            subscribe: () => ({ dispose }),
            snapshot: () => ({ seq: 0, value: { pad: 'x'.repeat(MCP_REPLY_MAX_BYTES) } })
          })
        }
      },
      access
    })
    const { rest } = await reading(gate.subscribe({ operation: 'demo.follow', caller: codex, input: {} }))
    expect(await rest()).toEqual([{ reason: 'reply-too-large' }])
    expect(dispose).toHaveBeenCalledOnce()
  })
})

describe('Der Strom endet, sobald der Zugriff endet', () => {
  it('Frist um: genau eine letzte Zeile access-expired, abgemeldet, und keine neue Anfrage', async () => {
    const { access, advance, events, source, subscribe } = granted()
    const { next, rest } = await reading(subscribe())
    await next()
    source.add(1)
    const names = events.names()
    advance(15 * MINUTE + 1)
    expect(source.subscribers()).toBe(0)
    source.add(1)
    expect(await rest()).toEqual([{ reason: 'access-expired' }])
    expect(events.names()).toEqual([...names, 'access.ended'])
    expect(access.current()).toEqual([])
  })

  it('kommt der Zeitgeber zu spät, geht nach der Frist trotzdem keine Änderung mehr hinaus', async () => {
    const { access, clock, source, subscribe } = granted()
    const { next, rest } = await reading(subscribe())
    await next()
    clock.now += 15 * MINUTE
    source.add(1)
    expect(await rest()).toEqual([{ reason: 'access-expired' }])
    expect(source.subscribers()).toBe(0)
    expect(access.overview(U).requests).toEqual([])
  })

  it('Widerruf, während ein Abruf wartet: Die wartende Zeile ist die letzte', async () => {
    const { access, source, subscribe } = granted()
    const { next } = await reading(subscribe())
    await next()
    const waiting = next()
    source.add(1)
    access.revoke(client, U)
    expect(await waiting).toEqual({ reason: 'access-revoked' })
    expect(await next()).toBeUndefined()
  })

  it('ein abgeholtes, noch nicht geschriebenes Element gilt nach dem Ende nicht mehr, das letzte schon (STROM-5)', async () => {
    const { clock, source, subscribe } = granted()
    const stream = await subscribe()
    const { next } = await reading(Promise.resolve(stream))
    await next()
    source.add(1)
    expect(await next()).toEqual({ seq: 1, change: { added: 1 } })
    expect(holds(stream)).toBe(true)
    // Der Zeitgeber kommt zu spät: `holds` fragt selbst.
    clock.now += 15 * MINUTE
    expect(holds(stream)).toBe(false)
    expect(await next()).toEqual({ reason: 'access-expired' })
    expect(holds(stream)).toBe(true)
  })

  it('Widerruf, während die Momentaufnahme gelesen wird oder die Quelle öffnet', async () => {
    const { access, source, subscribe } = granted()
    const { next } = await reading(subscribe())
    source.reading = new Promise(() => {})
    const first = next()
    await vi.waitFor(() => expect(source.reads()).toBe(1))
    access.revoke(client, U)
    expect(await first).toEqual({ reason: 'access-revoked' })

    const opening = deferred<AbortSignal>()
    const slow = granted({
      over: {
        open: ({ signal }) => {
          opening.resolve(signal)
          return new Promise(() => {})
        }
      }
    })
    const subscribed = slow.subscribe()
    const signal = await opening.promise
    slow.access.revoke(client, U)
    expect(await subscribed).toEqual({ reason: 'access-revoked' })
    expect(signal.aborted).toBe(true)
  })

  it('der Widerruf eines Client-Tokens beendet seinen Strom, bevor die Liste geschrieben ist', async () => {
    const { access, source, subscribe } = world()
    const file = memoryClientTokenFile()
    const clients = createClientTokens({ file, endAllOf: access.endAllOf, now: () => 1, newClientId: () => clientId })
    await clients.load()
    await clients.create('Codex', U)
    access.grant(client, U, 'see', 'app')
    const { next, rest } = await reading(subscribe())
    await next()
    const revoked = clients.revoke(clientId)
    expect(source.subscribers()).toBe(0)
    source.add(1)
    expect(await rest()).toEqual([{ reason: 'access-revoked' }])
    await revoked
  })

  it.each([
    ['ohne Lauf', {}],
    ['mit Lauf', { run: { provider: 'claude', workdir: U, runId: 'r-1' } as const }]
  ])('ein Token je Session %s endet: access-revoked, auch wenn die Erteilung weiter gilt', async (_name, bound) => {
    const { access, source, subscribe } = world()
    const sessions = createSessionTokens(undefined, { canonical: async (path) => path, platform: 'posix' })
    const { token, end } = sessions.issue({ agentId: SESSION_AGENT_ID, environment: U, sessionId: sid('s1'), ...bound })
    access.grant({ kind: 'agent', agentId: SESSION_AGENT_ID }, U, 'see', 'app')
    const caller = callerOfTokens({ sessions, clients: { recognize: () => undefined } }, { agentToken: token }, 'cli')
    if ('reason' in caller) throw new Error(caller.reason)
    const stream = await reading(subscribe(caller))
    await stream.next()
    end()
    expect(source.subscribers()).toBe(0)
    source.add(1)
    expect(await stream.rest()).toEqual([{ reason: 'access-revoked' }])
  })

  it('die Kern-Erweiterung geht aus: extension-off; ein neues Abonnement beginnt dann nicht', async () => {
    const { running, source, subscribe } = granted({ contributed: true })
    const { next, rest } = await reading(subscribe())
    expect(await next()).toEqual({ seq: 0, snapshot: { count: 0 } })
    source.add(1)
    running?.dispose()
    expect(source.subscribers()).toBe(0)
    expect(await rest()).toEqual([{ reason: 'extension-off' }])
    expect(await subscribe()).toEqual({ reason: 'extension-off' })
  })

  it('ein Strom endet, die übrigen laufen weiter', async () => {
    const { access, source, subscribe } = granted()
    access.grant({ kind: 'agent', agentId: SESSION_AGENT_ID }, U, 'see', 'app')
    const foreign = await reading(subscribe())
    const own = await reading(subscribe(ownAgent))
    await foreign.next()
    await own.next()
    access.revoke(client, U)
    source.add(1)
    expect(await foreign.rest()).toEqual([{ reason: 'access-revoked' }])
    expect(await own.next()).toEqual({ seq: 1, change: { added: 1 } })
    expect(source.subscribers()).toBe(1)
  })
})

describe('Der Aufrufer geht', () => {
  it('abbestellt: Der Puffer fällt weg, die letzte Zeile ist ended', async () => {
    const { source, subscribe } = granted()
    const leaving = new AbortController()
    const { next, rest } = await reading(subscribe(codex, leaving.signal))
    await next()
    source.add(1)
    leaving.abort()
    expect(source.subscribers()).toBe(0)
    expect(await rest()).toEqual([{ ended: true }])
  })

  it('schon vor dem Beginn abbestellt: ended, die Quelle öffnet nicht', async () => {
    const { open, source, subscribe } = granted()
    const { rest } = await reading(subscribe(codex, AbortSignal.abort()))
    expect(await rest()).toEqual([{ ended: true }])
    expect(open).not.toHaveBeenCalled()
    expect(source.subscribers()).toBe(0)
  })

  it('wer die Schleife verlässt, ohne abzubestellen, hinterlässt keinen Abonnenten, auch ohne einen Abruf', async () => {
    const { source, subscribe } = granted()
    const read = await reading(subscribe())
    await read.next()
    const unread = await reading(subscribe())
    expect(source.subscribers()).toBe(2)
    await read.leave()
    await unread.leave()
    expect(source.subscribers()).toBe(0)
  })
})

describe('Das Fenster (owner, agenten-zugriff/43)', () => {
  it('abonniert, ohne dass das Tor das Register fragt; Fristen und Widerrufe anderer beenden seinen Strom nicht', async () => {
    const { access, advance, gate, source } = granted()
    const check = vi.spyOn(access, 'check')
    const peek = vi.spyOn(access, 'peek')
    const { next } = await reading(gate.forWindow.subscribe({ operation: 'demo.follow', caller: owner, input: {} }))
    expect(await next()).toEqual({ seq: 0, snapshot: { count: 0 } })
    advance(15 * MINUTE + 1)
    access.revoke(client, U)
    source.add(1)
    expect(await next()).toEqual({ seq: 1, change: { added: 1 } })
    expect([check, peek].map((spy) => spy.mock.calls.length)).toEqual([0, 0])
    expect(access.overview(U).requests).toEqual([])
  })

  it('auch sein Strom sagt, ob ein abgeholtes Element noch hinaus darf (STROM-5)', async () => {
    const { gate } = granted()
    const gone = new AbortController()
    const call = { operation: 'demo.follow', caller: owner, input: {}, signal: gone.signal }
    const stream = await gate.forWindow.subscribe(call)
    const { next } = await reading(Promise.resolve(stream))
    expect(await next()).toEqual({ seq: 0, snapshot: { count: 0 } })
    expect(holds(stream)).toBe(true)
    gone.abort()
    expect(holds(stream)).toBe(false)
    expect(await next()).toEqual({ ended: true })
    expect(holds(stream)).toBe(true)
  })
})

describe('Abonnieren prüft wie ein Aufruf', () => {
  it('ohne Stufe keine Quelle, dafür die Anfrage; ein Aufruf und ein unbekannter Name sind hier unbekannt', async () => {
    const { access, gate, open, subscribe } = world()
    expect(await subscribe()).toEqual({ reason: 'access-pending' })
    expect(access.overview(U).requests).toHaveLength(1)
    expect(open).not.toHaveBeenCalled()
    const call = { caller: codex, input: { text: 'x' } }
    expect(await gate.subscribe({ ...call, operation: 'demo.echo' })).toEqual({ reason: 'unknown-operation' })
    expect(await gate.subscribe({ ...call, operation: 'demo.weg' })).toEqual({ reason: 'unknown-operation' })
    expect(await gate.answer({ ...call, operation: 'demo.follow' })).toEqual({ reason: 'unknown-operation' })
    expect(gate.available(codex).map(({ id }) => id)).toContain('demo.follow')
  })

  it('nur für eigene Läufe: Ein fremder Aufrufer bekommt no-access, ohne Anfrage', async () => {
    const { access } = world()
    const own = defineOperation({ ...follow, callers: 'own-runs' })
    const open = vi.fn<StreamHandler<typeof own>['open']>(async () => counterStream())
    const gate = createAgentApiGate({
      operations: [own] as const,
      handlers: { 'demo.follow': { scope: callerScope, open } },
      access
    })
    const subscribe = (caller: RecognizedCaller) => gate.subscribe({ operation: 'demo.follow', caller, input: {} })
    expect(await subscribe(codex)).toEqual({ reason: 'no-access' })
    expect(await subscribe(ownAgent)).toEqual({ reason: 'no-access' })
    expect(access.current()).toEqual([])
    expect(open).not.toHaveBeenCalled()
  })

  it('Ziel, Eingabe und eigene Gründe des Handlers; ein fremder Grund, ein Wurf oder ein falscher Wert ist operation-failed', async () => {
    const failed = { reason: 'operation-failed' }
    const { gate } = granted()
    expect(await gate.subscribe({ operation: 'demo.follow', caller: codex, input: { window: 1 } })).toMatchObject({
      reason: 'invalid-input'
    })
    const over = (open: StreamHandler<typeof follow>['open']) => granted({ over: { open } }).subscribe()
    expect(await over(async () => ({ reason: 'no-window' }))).toEqual({ reason: 'no-window' })
    // @ts-expect-error `erfunden` ist kein Grund von demo.follow
    expect(await over(async () => ({ reason: 'erfunden' }))).toEqual(failed)
    expect(await over(() => Promise.reject(new Error('kaputt')))).toEqual(failed)

    const source = counterStream()
    const broken = async () => ({ seq: 0, value: { count: 'viele' } }) as never
    const { rest } = await reading(over(async () => ({ ...source, snapshot: broken })))
    expect(await rest()).toEqual([failed])
    expect(source.subscribers()).toBe(0)
    const wrong = await reading(over(async () => source))
    await wrong.next()
    source.add('eins' as never)
    expect(await wrong.rest()).toEqual([failed])
  })

  it('ohne peek und onChange des Registers könnte niemand ihn beenden: Er beginnt nicht', async () => {
    const open = vi.fn<StreamHandler<typeof follow>['open']>(async () => counterStream())
    const gate = createAgentApiGate({
      operations: [follow] as const,
      handlers: { 'demo.follow': { scope: callerScope, open } },
      access: { check: () => ({ ok: true, level: 'see' }) }
    })
    expect(await gate.subscribe({ operation: 'demo.follow', caller: codex, input: {} })).toEqual({
      reason: 'operation-failed'
    })
    expect(open).not.toHaveBeenCalled()
  })
})
