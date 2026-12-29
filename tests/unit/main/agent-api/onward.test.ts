/**
 * Erweiterungen am Tor (agenten-zugriff/48, E161, E210, E217): der Weiterruf eines Handlers mit dem Aufrufer seiner
 * Anfrage, der Aufruf einer Erweiterung ohne Anfrage (`plugin`) und ein Aufrufer ohne Umgebung. Register, Beiträge und
 * Tor sind die echten; die Erweiterung `demo` bringt eine Operation mit, deren Handler weiterruft.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import {
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  createContributedOperations,
  type AnyOperationHandler,
  type OperationOffer,
  type RecognizedCaller
} from '@src/main/agent-api'
import { createTokenHold } from '@src/main/agent-api/token-hold'
import { holderOf, type Caller } from '@src/shared/agent-api/caller'
import { defineOperation, type AgentOperation } from '@src/shared/agent-api/define-operation'
import { absolutePath } from '@src/shared/brands'
import { counterStream } from '@tests/fakes/agent-stream'
import { recordingEvents } from '@tests/fakes/event-sink'
import { codex, follow, ownAgent, owner, U } from '@tests/support/agent-api-example'

const V = absolutePath('/v')
const shape = {
  useCase: 'test-the-gate',
  effect: 'read',
  needsApp: true,
  input: v.object({}),
  output: v.object({ said: v.string() }),
  reasons: {},
  description: 'Example.'
} as const
const read = defineOperation({ ...shape, id: 'kern.read', access: 'see' })
const write = defineOperation({ ...shape, id: 'kern.write', access: 'control' })
const human = defineOperation({ ...shape, id: 'kern.human', access: 'view', callers: 'human' })
const directHuman = defineOperation({
  ...shape,
  id: 'kern.direct-human',
  access: 'control',
  effect: 'write',
  callers: 'human',
  directWindow: true
})
const directFollow = defineOperation({ ...follow, id: 'kern.direct-follow', callers: 'human', directWindow: true })
const run = defineOperation({ ...shape, id: 'kern.run', access: 'view', callers: 'own-runs' })
const unnamed = defineOperation({ ...shape, id: 'kern.unnamed', access: 'view' })
const profile = defineOperation({ ...shape, id: 'kern.profile', access: 'view', wholeProfile: true })
const strict = defineOperation({ ...shape, id: 'kern.strict', access: 'view', input: v.object({ size: v.number() }) })
const KERNEL: readonly AgentOperation[] = [
  read,
  write,
  human,
  run,
  unnamed,
  profile,
  strict,
  follow,
  directHuman,
  directFollow
]
const CALLS = [
  ...[read, write, human, run, profile, strict, follow, directHuman, directFollow].map(({ id }) => id),
  'kern.gibtsnicht'
]

/** Die Operation der Erweiterung: Sie ruft `ask` weiter und nennt dessen Antwort. */
const outer = defineOperation({ ...shape, id: 'demo.outer', access: 'view', input: v.object({ ask: v.string() }) })

type Request = Parameters<Extract<AnyOperationHandler, { run: unknown }>['run']>[0]

function world(beforeReply?: () => void) {
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const seen: Caller[] = []
  const signals: AbortSignal[] = []
  /** Hält jeden Aufruf des Kerns auf, bis sein Signal abbricht. */
  let waits = false
  const source = counterStream()
  const directScope = vi.fn(callerScope)
  const directRun = vi.fn(async () => ({ ok: true as const, value: { said: directHuman.id } }))
  const directOpen = vi.fn(async () => source)
  const handler = (operation: AgentOperation): AnyOperationHandler =>
    operation.kind === 'stream'
      ? { scope: callerScope, open: async () => source }
      : {
          scope: callerScope,
          async run({ caller, signal }) {
            seen.push(caller)
            signals.push(signal)
            if (waits) await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))
            beforeReply?.()
            return { ok: true, value: { said: operation.id } }
          }
        }
  const contributed = createContributedOperations([outer])
  const inOuter = vi.fn(async ({ call, input }: Request) => {
    const answer = await call?.((input as { ask: string }).ask, {})
    return { ok: true as const, value: { said: JSON.stringify(answer) } }
  })
  let enabled = (_environment: string) => true
  const listeners = new Set<() => void>()
  const offer: OperationOffer = {
    extension: { id: 'demo', calls: CALLS },
    handlers: { [outer.id]: { scope: callerScope, run: inOuter } },
    enabled: (environment) => enabled(environment),
    onChange: (listener) => (listeners.add(listener), { dispose: () => void listeners.delete(listener) })
  }
  const added = contributed.add(offer)
  const gate = createAgentApiGate({
    operations: KERNEL,
    handlers: {
      ...Object.fromEntries(KERNEL.map((operation) => [operation.id, handler(operation)])),
      [directHuman.id]: { scope: directScope, run: directRun },
      [directFollow.id]: { scope: directScope, open: directOpen }
    } as never,
    access,
    contributed,
    isOpen: (environment) => environment === U
  })
  return {
    ...{ access, added, contributed, directOpen, directRun, directScope, gate, inOuter, seen, signals, source },
    hold: () => void (waits = true),
    switchFor(on: (environment: string) => boolean) {
      enabled = on
      for (const listener of [...listeners]) listener()
    },
    /** Ruft `demo.outer`, das `ask` weiterruft, und liest dessen Antwort. */
    async onward(caller: RecognizedCaller | typeof owner, ask: string, folder?: string) {
      const input = { ask }
      const answer =
        caller.kind === 'owner'
          ? await gate.forWindow.answer({ operation: outer.id, caller, input })
          : await gate.answer({ operation: outer.id, caller, input, folder })
      if ('reason' in answer) return { outer: answer.reason }
      return JSON.parse((answer.value as { said: string }).said) as object
    },
    work: gate.forExtension('demo')
  }
}

const granted = (level: 'view' | 'see' | 'control') => {
  const made = world()
  for (const caller of [codex, ownAgent] as const) made.access.grant(holderOf(caller as never), U, level)
  return made
}
const notNamed = { reason: 'no-access', detail: { rule: 'allowed_value', docs: 'calls' } }

describe('Weiterruf eines Handlers', () => {
  it.each([owner, codex, ownAgent])('als $kind: derselbe Aufrufer kommt an, mit seiner Stufe', async (caller) => {
    const { onward, seen } = granted('see')
    expect(await onward(caller, read.id)).toMatchObject({ ok: true, value: { said: read.id } })
    expect(seen).toEqual([caller])
    const above = await onward(caller, write.id)
    expect(above).toMatchObject(caller.kind === 'owner' ? { ok: true } : { reason: 'no-access' })
  })

  it('außerhalb von `calls`, unbekannt, falsche Eingabe: je ein Grund des Tors, kein Handler läuft', async () => {
    const { onward, seen } = granted('control')
    expect(await onward(owner, unnamed.id)).toEqual(notNamed)
    expect(await onward(codex, unnamed.id)).toEqual(notNamed)
    expect(await onward(codex, 'kern.gibtsnicht')).toEqual({ reason: 'unknown-operation' })
    expect(await onward(codex, strict.id)).toMatchObject({ reason: 'invalid-input', detail: { path: '/size' } })
    expect(await onward(codex, follow.id)).toEqual({ reason: 'unknown-operation' })
    expect(seen).toEqual([])
  })

  it('ohne Stufe `no-access`, auch abgelaufen oder beendet, und das Register bleibt, wie es ist', async () => {
    const { access, gate, onward } = granted('view')
    const before = JSON.stringify(access.overview(U))
    expect(await onward(codex, read.id)).toEqual({ reason: 'no-access' })
    expect(JSON.stringify(access.overview(U))).toBe(before)
    expect(access.overview(U).requests).toEqual([])
    // Dieselbe Operation von außen fragt den Nutzer: Der Unterschied liegt am Weiterruf.
    expect(await gate.answer({ operation: read.id, caller: codex, input: {} })).toEqual({ reason: 'access-pending' })
    expect(await onward(codex, read.id)).toEqual({ reason: 'no-access' })
    access.grant(holderOf(ownAgent as never), U, 'see')
    access.revoke(holderOf(ownAgent as never), U)
    expect(await onward(ownAgent, read.id)).toEqual({ reason: 'no-access' })
  })

  it('meldet einen Entzug während des Weiterrufs nur als no-access und fragt nicht neu an', async () => {
    // Der eigene Agent behält „view“ für demo.outer. So sehen wir die Antwort des inneren Aufrufs.
    const holder = holderOf(ownAgent)
    const { access, onward, seen, gate } = world(() => access.revoke(holder, U))
    access.grant(holder, U, 'see')
    const answer = await onward(ownAgent, read.id)
    expect(seen).toEqual([ownAgent])
    expect(answer).toEqual({ reason: 'no-access' })
    expect(access.overview(U).requests).toEqual([])
    expect(await gate.answer({ caller: ownAgent, operation: read.id, input: {} })).toEqual({ reason: 'access-revoked' })
  })

  it('nur der Mensch: erreicht ihn der Handler für das Fenster, für jeden anderen nicht', async () => {
    const { onward } = granted('control')
    expect(await onward(owner, human.id)).toMatchObject({ ok: true })
    expect(await onward(codex, human.id)).toEqual({ reason: 'human-only' })
    expect(await onward(ownAgent, human.id)).toEqual({ reason: 'human-only' })
  })

  it('im Namen eines Laufs: keine Operation nur für eigene Läufe, und der Ordner wird nicht erneut geprüft', async () => {
    const { gate, onward, seen } = granted('see')
    const workdir = absolutePath('/u/arbeit')
    const inRun = { ...ownAgent, run: { provider: 'claude', workdir, runId: 'r1' } } as const
    const canonical = vi.fn(async (path: string) => path)
    const held = createTokenHold({ run: inRun.run, environment: U }, { canonical, platform: 'posix' }, false)
    const caller = { ...inRun, hold: held }
    expect(await gate.answer({ operation: run.id, caller, input: {}, folder: workdir })).toMatchObject({ ok: true })
    seen.length = 0
    canonical.mockClear()
    expect(await onward(caller, run.id, workdir)).toEqual({ reason: 'no-access' })
    const once = canonical.mock.calls.length
    canonical.mockClear()
    expect(await onward(caller, read.id, workdir)).toMatchObject({ ok: true })
    expect(canonical.mock.calls.length).toBe(once)
    expect(seen).toEqual([inRun])
    expect(await onward(caller, read.id, '/fremd')).toEqual({ outer: 'outside-scope' })
  })

  it('endet mit der Anfrage, auch mit eigenem Signal; das eigene Signal beendet ihn früher', async () => {
    const { gate, hold, inOuter, signals } = world()
    hold()
    const answers: unknown[] = []
    const own = new AbortController()
    inOuter.mockImplementation(async ({ call }: Request) => {
      answers.push(await call?.(read.id, {}, { signal: own.signal }))
      return { ok: true, value: { said: '' } }
    })
    const asked = new AbortController()
    const ask = (signal: AbortSignal) =>
      gate.forWindow.answer({ operation: outer.id, caller: owner, input: { ask: '' }, signal })
    const first = ask(asked.signal)
    await vi.waitFor(() => expect(signals).toHaveLength(1))
    asked.abort()
    await first
    expect(answers).toEqual([{ reason: 'operation-failed' }])
    expect(signals[0]?.aborted).toBe(true)
    const second = ask(new AbortController().signal)
    await vi.waitFor(() => expect(signals).toHaveLength(2))
    own.abort()
    await second
    expect(signals[1]?.aborted).toBe(true)
  })

  it('ein Weiterruf, auf den der Handler nicht wartet, endet mit dessen Antwort', async () => {
    const { gate, hold, inOuter, signals } = world()
    hold()
    let late: Request['call']
    inOuter.mockImplementation(async ({ call }: Request) => {
      late = call
      void call?.(read.id, {})
      await vi.waitFor(() => expect(signals).toHaveLength(1))
      return { ok: true, value: { said: '' } }
    })
    await gate.forWindow.answer({ operation: outer.id, caller: owner, input: { ask: '' } })
    expect(signals[0]?.aborted).toBe(true)
    expect(await late?.(read.id, {})).toEqual({ reason: 'operation-failed' })
    expect(signals).toHaveLength(1)
  })

  it('ein Handler des Kerns bekommt keinen Weiterruf', async () => {
    const asked = vi.fn(async (_request: Request) => ({ ok: true as const, value: { said: '' } }))
    const { access, contributed } = world()
    const handlers = { [read.id]: { scope: callerScope, run: asked } } as never
    const gate = createAgentApiGate({ operations: [read], handlers, access, contributed })
    await gate.forWindow.answer({ operation: read.id, caller: owner, input: {} })
    expect(asked.mock.calls[0]?.[0]).not.toHaveProperty('call')
  })
})

describe('Operationen nur direkt vom Fenster', () => {
  it('lehnt den Weiterruf eines Aufrufs vor der Zielbestimmung ab', async () => {
    const { directRun, directScope, onward } = granted('control')
    for (const caller of [owner, codex, ownAgent]) {
      expect.soft(await onward(caller, directHuman.id), caller.kind).toEqual({ reason: 'no-access' })
    }
    expect.soft(directScope).not.toHaveBeenCalled()
    expect(directRun).not.toHaveBeenCalled()
  })

  it('lehnt den Weiterruf eines Stroms vor der Zielbestimmung ab', async () => {
    const { directOpen, directScope, inOuter, onward } = granted('control')
    inOuter.mockImplementation(async ({ subscribe }: Request) => {
      const stream = await subscribe?.(directFollow.id, {})
      const answer = stream && 'reason' in stream ? stream : { opened: stream !== undefined }
      return { ok: true, value: { said: JSON.stringify(answer) } }
    })
    for (const caller of [owner, codex, ownAgent]) {
      expect.soft(await onward(caller, directFollow.id), caller.kind).toEqual({ reason: 'no-access' })
    }
    expect.soft(directScope).not.toHaveBeenCalled()
    expect(directOpen).not.toHaveBeenCalled()
  })

  it('erlaubt dem Fenster den direkten Aufruf und das direkte Abonnieren', async () => {
    const { directOpen, directRun, gate, source } = world()
    expect(await gate.forWindow.answer({ operation: directHuman.id, caller: owner, input: {} })).toEqual({
      ok: true,
      value: { said: directHuman.id }
    })
    const stream = await gate.forWindow.subscribe({ operation: directFollow.id, caller: owner, input: {} })
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    try {
      expect((await elements.next()).value).toEqual({ seq: 0, snapshot: { count: 0 } })
    } finally {
      await elements.return?.()
    }
    expect(directRun).toHaveBeenCalledOnce()
    expect(directOpen).toHaveBeenCalledOnce()
    expect(source.subscribers()).toBe(0)
  })
})

describe('Eine Erweiterung ruft ohne Anfrage', () => {
  const here = { environment: U }
  const nowhere = { environment: null }

  it('kommt als `plugin` mit Kennung und Umgebung an; das Register fragt niemand', async () => {
    const { access, seen, work } = world()
    expect(await work.call(write.id, {}, here)).toMatchObject({ ok: true })
    expect(await work.call(profile.id, {}, nowhere)).toMatchObject({ ok: true })
    expect(seen).toEqual([
      { kind: 'plugin', id: 'demo', environment: U },
      { kind: 'plugin', id: 'demo', environment: undefined }
    ])
    expect(access.overview(U)).toEqual({ grants: [], requests: [] })
  })

  it('ohne Umgebung nur das ganze Profil, eine nicht offene gar nicht', async () => {
    const { seen, work } = world()
    expect(await work.call(read.id, {}, nowhere)).toEqual({ reason: 'environment-not-open' })
    for (const { id } of [read, profile])
      expect(await work.call(id, {}, { environment: V })).toEqual({ reason: 'environment-not-open' })
    expect(seen).toEqual([])
  })

  it('erreicht nie, was nur der Mensch oder ein eigener Lauf darf, und nichts außerhalb von `calls`', async () => {
    const { work } = world()
    expect(await work.call(human.id, {}, here)).toEqual({ reason: 'human-only' })
    expect(await work.call(run.id, {}, here)).toEqual({ reason: 'no-access' })
    expect(await work.call(unnamed.id, {}, here)).toEqual(notNamed)
  })

  it('aus für diese Umgebung oder ganz: `extension-off`; geht sie im Aufruf aus, endet er so', async () => {
    const { added, gate, hold, signals, switchFor, work } = world()
    switchFor((environment) => environment !== U)
    expect(await work.call(read.id, {}, here)).toEqual({ reason: 'extension-off' })
    expect(await work.call(profile.id, {}, nowhere)).toMatchObject({ ok: true })
    switchFor(() => true)
    hold()
    const waiting = work.call(read.id, {}, here)
    await vi.waitFor(() => expect(signals).toHaveLength(2))
    added.dispose()
    expect(await waiting).toEqual({ reason: 'extension-off' })
    expect(signals[1]?.aborted).toBe(true)
    expect(await work.call(profile.id, {}, nowhere)).toEqual({ reason: 'extension-off' })
    expect(await gate.forExtension('unbekannt').call(read.id, {}, here)).toEqual({ reason: 'extension-off' })
  })

  it('abonniert einen Strom; er endet mit `extension-off`, sobald sie ausgeht', async () => {
    const { source, switchFor, work } = world()
    const stream = await work.subscribe(follow.id, {}, here)
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    expect((await elements.next()).value).toMatchObject({ snapshot: { count: 0 } })
    source.add(2)
    expect((await elements.next()).value).toMatchObject({ change: { added: 2 } })
    switchFor(() => false)
    expect((await elements.next()).value).toEqual({ reason: 'extension-off' })
    expect(source.subscribers()).toBe(0)
  })
})

it('ein Fenster auf der Startseite erreicht das ganze Profil, sonst nennt das Tor den Grund', async () => {
  const { gate, seen } = world()
  const start = { kind: 'owner' } as const
  const ask = (operation: string) => gate.forWindow.answer({ operation, caller: start, input: { ask: '' } })
  expect(await ask(profile.id)).toMatchObject({ ok: true })
  expect(await ask(read.id)).toEqual({ reason: 'environment-not-open' })
  expect(await ask(outer.id)).toEqual({ reason: 'environment-not-open' })
  expect(seen).toEqual([start])
})
