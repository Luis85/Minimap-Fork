/**
 * Konformitätssuite für den Port „Lokale Tür“ (agenten-zugriff/16): was Host und Client zusagen, der Adapter mit
 * Pipe oder Socket (`src/main/adapters/agent-api-door/`) wie der Ersatz `memoryAgentDoor` aus
 * `tests/fakes/agent-door.ts`. Eine Umsetzung bringt eine Fabrik mit, die einen Host und einen Client zu ihm liefert,
 * noch ohne offene Tür.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { deferred } from '../support/deferred'
import type {
  AgentDoorAnswer,
  AgentDoorClient,
  AgentDoorHost,
  AgentDoorListener,
  AgentDoorStreams
} from '../../src/main/ports/agent-api-door'

export interface DoorPair {
  host: AgentDoorHost
  client: AgentDoorClient & AgentDoorStreams
}

export function agentDoorConformance(name: string, open: () => Promise<DoorPair> | DoorPair) {
  describe(`AgentDoor: ${name}`, () => {
    const listeners: AgentDoorListener[] = []
    afterEach(() => {
      for (const listener of listeners.splice(0)) listener.dispose()
    })

    async function opened(answer: AgentDoorAnswer) {
      const pair = await open()
      const listener = await pair.host.open(answer)
      if ('reason' in listener) throw new Error('Tür nicht offen')
      listeners.push(listener)
      return { ...pair, listener }
    }

    it('ohne offene Tür antwortet der Client sofort app-not-running', async () => {
      const { client } = await open()
      expect(await client.ask({ hello: 1 })).toEqual({ reason: 'app-not-running' })
    })

    it('gibt die Zeile als Objekt an die Tür und deren Antwort zurück', async () => {
      const { client } = await opened(async (frame) => ({ seen: frame }))
      expect(await client.ask({ operation: 'demo.echo', input: { text: 'ä' } })).toEqual({
        reply: { seen: { operation: 'demo.echo', input: { text: 'ä' } } }
      })
    })

    it('beantwortet Anfragen nacheinander, jede mit ihrer Antwort', async () => {
      let count = 0
      const { client } = await opened(async () => ({ count: ++count }))
      expect(await client.ask({})).toEqual({ reply: { count: 1 } })
      expect(await client.ask({})).toEqual({ reply: { count: 2 } })
    })

    it('ein langes Warten hält die nächste Frage nicht auf', async () => {
      const released = deferred<void>()
      const { client } = await opened(async (frame) => {
        if ((frame as { wait?: true }).wait) await released.promise
        return { frame }
      })
      const waiting = client.ask({ wait: true })
      expect(await client.ask({ n: 2 })).toEqual({ reply: { frame: { n: 2 } } })
      released.resolve()
      expect(await waiting).toEqual({ reply: { frame: { wait: true } } })
    })

    it('bricht der Client ab, endet seine Frage sofort und das Signal des Aufrufs bricht ab (agenten-zugriff/30)', async () => {
      const began = deferred<AbortSignal>()
      const { client } = await opened((_frame, signal) => {
        began.resolve(signal)
        return new Promise(() => {})
      })
      const leaving = new AbortController()
      const asked = client.ask({}, { signal: leaving.signal })
      const signal = await began.promise
      expect(signal.aborted).toBe(false)
      leaving.abort()
      expect(await asked).toEqual({ reason: 'no-answer' })
      await expect.poll(() => signal.aborted).toBe(true)
      expect(await client.ask({}, { signal: leaving.signal })).toEqual({ reason: 'no-answer' })
    })

    describe('Ströme (agenten-zugriff/38)', () => {
      const line = (seq: number) => ({ ok: true, result: { seq, change: seq } })
      const last = { ok: true, result: { ended: true } }

      /** Eine Tür, deren Strom die Zeilen aus `lines` schickt und dann bis zum Abbruch wartet. */
      async function streaming(lines: readonly object[]) {
        const signals: AbortSignal[] = []
        const pair = await opened(async (_frame, signal) => {
          signals.push(signal)
          return (async function* () {
            yield* lines
            if (!signal.aborted) await new Promise((done) => signal.addEventListener('abort', done, { once: true }))
          })()
        })
        return { ...pair, signals }
      }
      const collected = async (stream: ReturnType<AgentDoorStreams['subscribe']>) => {
        const all: unknown[] = []
        for await (const one of stream) all.push(one)
        return all
      }

      it('kommen in Folge, jede Zeile mit der id des Aufrufs, und enden mit der letzten', async () => {
        const { client, signals } = await streaming([line(1), line(2), last, line(3)])
        expect(await collected(client.subscribe({}))).toEqual(
          [line(1), line(2), last].map((reply) => ({ reply: { ...reply, id: 1 } }))
        )
        await expect.poll(() => signals[0]?.aborted).toBe(true)
      })

      it('eine einzelne Antwort, etwa ein Grund, ist die einzige Zeile', async () => {
        const { client } = await opened(async () => ({ ok: false, reason: 'no-access' }))
        expect(await collected(client.subscribe({}))).toEqual([{ reply: { ok: false, reason: 'no-access', id: 1 } }])
      })

      it('bestellt der Leser ab oder verlässt er die Schleife, bricht das Signal ab und es kommt nichts mehr', async () => {
        const { client, signals } = await streaming([line(1)])
        const leaving = new AbortController()
        const got: unknown[] = []
        for await (const one of client.subscribe({}, { signal: leaving.signal })) {
          got.push(one)
          leaving.abort()
        }
        expect(got).toEqual([{ reply: { ...line(1), id: 1 } }])
        await expect.poll(() => signals[0]?.aborted).toBe(true)
        for await (const _one of client.subscribe({})) break
        await expect.poll(() => signals[1]?.aborted).toBe(true)
        expect(await collected(client.subscribe({}, { signal: leaving.signal }))).toEqual([])
      })

      it('schließt die Tür, endet der Strom mit no-answer; ohne Tür beginnt er mit app-not-running', async () => {
        const { client, listener, signals } = await streaming([line(1)])
        const lines = client.subscribe({})[Symbol.asyncIterator]()
        await lines.next()
        listener.dispose()
        expect((await lines.next()).value).toEqual({ reason: 'no-answer' })
        expect((await lines.next()).done).toBe(true)
        await expect.poll(() => signals[0]?.aborted).toBe(true)
        expect(await collected(client.subscribe({}))).toEqual([{ reason: 'app-not-running' }])
      })
    })

    it('nennt eine Adresse, schon vor dem Öffnen dieselbe', async () => {
      const { host, listener } = await opened(async () => ({}))
      expect(listener.address).not.toBe('')
      expect(listener.address).toBe(host.address)
    })

    it('nach dispose antwortet der Client app-not-running', async () => {
      const { client, listener } = await opened(async () => ({}))
      listener.dispose()
      expect(await client.ask({})).toEqual({ reason: 'app-not-running' })
    })
  })
}
