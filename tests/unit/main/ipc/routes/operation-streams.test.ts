/**
 * Ströme der Agenten-API im Fenster (agenten-zugriff/43, sechstes Kriterium): Folge, Rückstand, Grenze je Fenster und
 * jedes Ende, bei dem niemand mehr zuhören darf. Echt sind Router, Tor, Bereiche der Fenster und deren Abbau über die
 * Ereignisse der Seite (`track`); die Quelle ist der Zähler aus `tests/fakes/agent-stream.ts`.
 */
import { EventEmitter } from 'node:events'
import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type * as v from 'valibot'
import {
  callerScope,
  createAgentApiGate,
  type AgentApiGate,
  type StreamElement,
  type StreamHandler
} from '@src/main/agent-api'
import { routeOperationStreams } from '@src/main/ipc/routes/agent-operations'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { Disposable } from '@src/main/ports/disposable'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { operationStreams } from '@src/shared/contract/operation-streams'
import { Failed } from '@src/shared/failure'
import { heldBy } from '@src/shared/util/async-iterable'
import { counterStream } from '@tests/fakes/agent-stream'
import { fakePage } from '@tests/fakes/connection'
import { echo, follow, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'

type Element = v.InferOutput<typeof operationStreams.element.value>
const V = absolutePath('/v')
const ENDINGS = ['destroyed', 'did-navigate', 'render-process-gone'] as const

interface WorldOptions {
  bufferBytes?: number
  over?: Partial<StreamHandler<typeof follow>>
  /** Statt des Stroms aus dem echten Tor. */
  stream?: AsyncIterable<StreamElement>
}

function world({ bufferBytes, over = {}, stream }: WorldOptions = {}) {
  const source = counterStream()
  const check = vi.fn(() => ({ reason: 'no-access' as const, askable: true }))
  const peek = vi.fn(check)
  const gate = createAgentApiGate({
    operations: [echo, follow] as const,
    handlers: {
      'demo.echo': { scope: callerScope, run: async () => ({ ok: true, value: { said: '' } }) },
      'demo.follow': { scope: callerScope, open: async () => source, ...over }
    },
    access: { check, peek, onChange: () => ({ dispose: () => undefined }) },
    ...(bufferBytes !== undefined && { streamBufferBytes: bufferBytes })
  })
  const environments = new Map<string, AbsolutePath>()
  const scopes = createConnectionScopes(vi.fn())
  const app = new EventEmitter()
  scopes.track({
    on: (event, listener) => {
      app.on(event, listener)
      return { dispose: () => undefined }
    }
  })
  const registry = {
    environmentOf: ({ id }: { id: string }) => {
      const path = environments.get(id)
      return path ? { path, name: path } : null
    }
  }
  const forWindow: AgentApiGate['forWindow'] = stream
    ? { ...gate.forWindow, subscribe: async () => stream }
    : gate.forWindow
  let area: Disposable = { dispose: () => undefined }
  const route = routeHarness((router) => {
    area = routeOperationStreams(router, { gate: forWindow, registry, scopeOf: scopes.scopeOf })
  })

  /** Ein Fenster, das jedes Element liest und quittiert, solange `reads` gilt. */
  function open(pageId: number, environment?: AbsolutePath) {
    const page = fakePage(pageId)
    if (environment) environments.set(page.id, environment)
    const contents = Object.assign(new EventEmitter(), { id: page.id, kind: page.kind })
    app.emit('web-contents-created', {}, contents)
    const got: Element[] = []
    const window = {
      page,
      reads: true,
      take: (subscription: string) => route.send(operationStreams.taken, { subscription }, page),
      subscribe: (subscription: string = randomUUID(), input = {}, operation = 'demo.follow') =>
        route.call(operationStreams.subscribe, { subscription, operation, input }, page),
      unsubscribe: (subscription: string) => route.send(operationStreams.unsubscribe, { subscription }, page),
      /** Was ein Abonnement bekam, oder alle. */
      elements: (subscription?: string) =>
        got.filter((one) => !subscription || one.subscription === subscription).map(({ element }) => element),
      end(how: (typeof ENDINGS)[number]) {
        if (how === 'destroyed') page.close()
        contents.emit(how)
      }
    }
    page.send.mockImplementation((channel, value) => {
      expect(channel).toBe(operationStreams.element.channel)
      const one = value as Element
      got.push(one)
      if (window.reads) window.take(one.subscription)
    })
    return window
  }
  return { check, dispose: () => area.dispose(), log: route.log, open, peek, source }
}

/** Ein paar Runden der Warteschlange, damit ein Element zu viel auch ankäme. */
const settled = async () => {
  for (let round = 0; round < 50; round += 1) await Promise.resolve()
}

describe('Ein Strom im Fenster (agenten-zugriff/43)', () => {
  it('zuerst die Momentaufnahme, dann jede Änderung in Folge, auch die vom Öffnen; niemand fragt das Register', async () => {
    const { check, open, peek, source } = world()
    const window = open(1, U)
    const id = randomUUID()
    source.add(5)
    const reading = deferred<void>()
    source.reading = reading.promise
    expect(await window.subscribe(id)).toEqual({ ok: true })
    // Die Momentaufnahme steht bei 5; diese Änderungen kommen, bevor das Fenster sein erstes Element hat.
    await vi.waitFor(() => expect(source.reads()).toBe(1))
    source.add(1)
    source.add(2)
    reading.resolve()
    await vi.waitFor(() => expect(window.elements()).toHaveLength(3))
    source.add(3, 'drei')
    await vi.waitFor(() => expect(window.elements()).toHaveLength(4))
    expect(window.elements(id)).toEqual([
      { seq: 1, snapshot: { count: 5 } },
      { seq: 2, change: { added: 1 } },
      { seq: 3, change: { added: 2 } },
      { seq: 4, change: { added: 3, note: 'drei' } }
    ])
    expect(check).not.toHaveBeenCalled()
    expect(peek).not.toHaveBeenCalled()
  })

  it('Abbestellen gibt genau ein letztes Element, auch wenn das Fenster nichts mehr quittiert; danach ist die Kennung frei', async () => {
    const { open, source } = world()
    const window = open(1, U)
    window.reads = false
    const id = randomUUID()
    await window.subscribe(id)
    await vi.waitFor(() => expect(window.elements()).toHaveLength(1))
    source.add(1)
    window.unsubscribe(id)
    expect(source.subscribers()).toBe(0)
    await vi.waitFor(() => expect(window.elements()).toEqual([{ seq: 0, snapshot: { count: 0 } }, { ended: true }]))
    await settled()
    expect(window.elements()).toHaveLength(2)
    expect(await window.subscribe(id)).toEqual({ ok: true })
  })

  it('ein Fehler der Quelle endet mit seinem Grund; das letzte Element braucht keine Quittung', async () => {
    const { open, source } = world()
    const window = open(1, U)
    const id = randomUUID()
    await window.subscribe(id)
    await vi.waitFor(() => expect(window.elements()).toHaveLength(1))
    window.reads = false
    source.add('kaputt' as never)
    await vi.waitFor(() => expect(window.elements().at(-1)).toEqual({ reason: 'operation-failed' }))
    expect(source.subscribers()).toBe(0)
    expect(await window.subscribe(id)).toEqual({ ok: true })
  })
})

describe('Begrenzt je Fenster', () => {
  it('ein Fenster, das nicht quittiert, bekommt nichts weiter; über dem Puffer folgt eine Momentaufnahme mit missed', async () => {
    const { open, source } = world({ bufferBytes: 200 })
    const window = open(1, U)
    window.reads = false
    const id = randomUUID()
    await window.subscribe(id)
    await vi.waitFor(() => expect(window.elements()).toHaveLength(1))
    for (let count = 0; count < 50; count += 1) source.add(1)
    await settled()
    expect(window.elements()).toHaveLength(1)
    window.take(id)
    await vi.waitFor(() => expect(window.elements()).toHaveLength(2))
    expect(window.elements()[1]).toEqual({ seq: 50, missed: true, snapshot: { count: 50 } })
  })

  it('32 Ströme zugleich, der nächste ist too-many-streams; je Fenster gezählt, und ein Ende macht Platz', async () => {
    const { open, source } = world()
    const window = open(1, U)
    const ids = Array.from({ length: 32 }, () => randomUUID())
    const answers = await Promise.all([...ids, randomUUID()].map((id) => window.subscribe(id)))
    expect(answers.filter((answer) => 'ok' in answer)).toHaveLength(32)
    expect(answers.at(-1)).toEqual({ reason: 'too-many-streams' })
    expect(await open(2, U).subscribe()).toEqual({ ok: true })
    expect(source.subscribers()).toBe(33)
    window.unsubscribe(ids[0]!)
    await vi.waitFor(async () => expect(await window.subscribe(ids[0]!)).toEqual({ ok: true }))
  })

  it('eine laufende Kennung, die Startseite und ein Grund des Tors: kein Abonnement, und der Platz bleibt frei', async () => {
    const { open, source } = world()
    const window = open(1, U)
    const id = randomUUID()
    expect(await window.subscribe(id, {}, 'demo.echo')).toEqual({ reason: 'unknown-operation' })
    expect(await window.subscribe(id, { window: 7 })).toEqual({ reason: 'invalid-input' })
    expect(await window.subscribe(id)).toEqual({ ok: true })
    expect(await window.subscribe(id)).toEqual({ reason: 'invalid-input' })
    expect(await open(2).subscribe()).toEqual({ reason: 'no-environment' })
    expect(source.subscribers()).toBe(1)
  })
})

describe('Ein anderes Fenster', () => {
  it('bekommt kein Element, beendet nichts und quittiert nichts, auch mit derselben Kennung', async () => {
    const { open, source } = world()
    const [mine, sibling, foreign] = [open(1, U), open(2, U), open(3, V)]
    mine.reads = false
    const id = randomUUID()
    await mine.subscribe(id)
    await vi.waitFor(() => expect(mine.elements()).toHaveLength(1))
    source.add(1)
    for (const other of [sibling, foreign]) {
      other.unsubscribe(id)
      other.take(id)
    }
    await settled()
    expect(source.subscribers()).toBe(1)
    expect(mine.elements()).toHaveLength(1)
    // Dieselbe Kennung im anderen Fenster ist ein eigenes Abonnement.
    expect(await sibling.subscribe(id)).toEqual({ ok: true })
    sibling.unsubscribe(id)
    expect(source.subscribers()).toBe(1)
    mine.take(id)
    await vi.waitFor(() => expect(mine.elements().at(-1)).toEqual({ seq: 1, change: { added: 1 } }))
    expect(foreign.elements()).toEqual([])
  })
})

describe.each(ENDINGS)('Das Fenster endet: %s', (how) => {
  it('kein Abonnent bleibt, und an die Seite geht nichts mehr; die neu geladene abonniert von vorn', async () => {
    const { open, source } = world()
    const window = open(1, U)
    const other = open(2, U)
    const ids = [randomUUID(), randomUUID()]
    for (const id of ids) await window.subscribe(id)
    await other.subscribe()
    await vi.waitFor(() => expect(window.elements()).toHaveLength(2))
    window.end(how)
    expect(source.subscribers()).toBe(1)
    source.add(1)
    await settled()
    expect(window.elements()).toHaveLength(2)
    if (how === 'destroyed') return
    expect(await window.subscribe(ids[0])).toEqual({ ok: true })
    await vi.waitFor(() => expect(window.elements()).toHaveLength(3))
    expect(source.subscribers()).toBe(2)
  })

  it('auch während der Handler öffnet oder die Momentaufnahme liest: 0 Abonnenten, kein Element', async () => {
    const opening = deferred<void>()
    const reading = deferred<void>()
    const late = world({
      over: {
        open: async () => {
          await opening.promise
          return late.source
        }
      }
    })
    const window = late.open(1, U)
    const asked = window.subscribe()
    await settled()
    window.end(how)
    opening.resolve()
    await asked
    await settled()
    expect(late.source.subscribers()).toBe(0)
    expect(window.elements()).toEqual([])

    const slow = world()
    slow.source.reading = reading.promise
    const second = slow.open(1, U)
    await second.subscribe()
    await vi.waitFor(() => expect(slow.source.reads()).toBe(1))
    second.end(how)
    reading.resolve()
    await settled()
    expect(slow.source.subscribers()).toBe(0)
    expect(second.elements()).toEqual([])
  })
})

it('eine Seite, die schon geschlossen ist, bekommt kein Abonnement', async () => {
  const { open, source } = world()
  const window = open(1, U)
  window.end('destroyed')
  await window.subscribe()
  await settled()
  expect(source.subscribers()).toBe(0)
  expect(window.elements()).toEqual([])
})

it('die Route wird abgebaut: 0 Abonnenten in jedem Fenster, und kein Element geht mehr hinaus', async () => {
  const { dispose, open, source } = world()
  const windows = [open(1, U), open(2, U)]
  for (const window of windows) {
    window.reads = false
    await window.subscribe()
    await vi.waitFor(() => expect(window.elements()).toHaveLength(1))
  }
  expect(source.subscribers()).toBe(2)
  dispose()
  expect(source.subscribers()).toBe(0)
  source.add(1)
  await settled()
  for (const window of windows) expect(window.elements().filter((element) => 'change' in element)).toEqual([])
})

describe('Die Eingabe eines Abonnements ist begrenzt', () => {
  /** Die Eingabe als JSON mit genau `length` Zeichen. */
  const long = (length: number) => ({ text: 'a'.repeat(length - '{"text":""}'.length) })
  const cyclic: Record<string, unknown> = {}
  cyclic['self'] = cyclic

  it('bis 100 000 Zeichen JSON und 128 Zeichen Operation kommt sie ans Tor', async () => {
    const { open, source } = world()
    const window = open(1, U)
    expect(await window.subscribe(undefined, long(100_000))).toEqual({ ok: true })
    expect(await window.subscribe(undefined, {}, 'x'.repeat(128))).toEqual({ reason: 'unknown-operation' })
    expect(source.subscribers()).toBe(1)
  })

  it.each([
    ['über 100 000 Zeichen', long(100_001), undefined],
    ['mit BigInt', { a: 1n }, undefined],
    ['zyklisch', cyclic, undefined],
    ['mit zu langer Operation', {}, 'x'.repeat(129)]
  ])('%s weist der Router sie ab und protokolliert es', async (_name, input, operation) => {
    const { log, open, source } = world()
    const window = open(1, U)
    await expect(window.subscribe(undefined, input, operation)).rejects.toBeInstanceOf(Failed)
    expect(log).toHaveBeenCalledOnce()
    expect(source.subscribers()).toBe(0)
  })
})

describe('Was der Strom des Tors sagt', () => {
  it('ein Element, das beim Senden nicht mehr gilt, bleibt liegen; das letzte geht hinaus (STROM-5)', async () => {
    let current = true
    async function* elements(): AsyncGenerator<StreamElement> {
      yield { seq: 0, snapshot: { count: 0 } }
      current = false
      yield { seq: 1, change: { added: 1 } }
      current = true
      yield { reason: 'access-revoked' }
    }
    const window = world({ stream: heldBy(elements(), { holds: () => current }) }).open(1, U)
    expect(await window.subscribe()).toEqual({ ok: true })
    await vi.waitFor(() => expect(window.elements().at(-1)).toEqual({ reason: 'access-revoked' }))
    expect(window.elements()).toEqual([{ seq: 0, snapshot: { count: 0 } }, { reason: 'access-revoked' }])
  })

  it('wirft er, ist das letzte Element operation-failed, und die Kennung ist wieder frei', async () => {
    // eslint-disable-next-line require-yield
    async function* broken(): AsyncGenerator<StreamElement> {
      throw new Error('kaputt')
    }
    const window = world({ stream: broken() }).open(1, U)
    const id = randomUUID()
    expect(await window.subscribe(id)).toEqual({ ok: true })
    await vi.waitFor(() => expect(window.elements()).toEqual([{ reason: 'operation-failed' }]))
    expect(await window.subscribe(id)).toEqual({ ok: true })
  })
})
