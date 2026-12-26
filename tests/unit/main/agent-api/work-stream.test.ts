/**
 * Eine Arbeit als Strom (workflow-board/84): Er beginnt mit dem ersten Schritt, schickt danach jeden weiteren und zuletzt
 * das Ergebnis, und endet dann von selbst; durch das echte Tor.
 */
import { describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { createAgentApiGate, type StreamElement } from '@src/main/agent-api'
import { callerScope } from '@src/main/agent-api/gate'
import { workStream } from '@src/main/agent-api/work-stream'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { deferred } from '@tests/support/deferred'
import { codex } from '@tests/support/agent-api-example'

type Said = { done: number; result?: string | undefined }
const demo = defineOperation({
  ...{ id: 'demo.work', kind: 'stream', useCase: 'demo', access: 'see', effect: 'write', needsApp: true },
  input: v.object({}),
  snapshot: v.strictObject({ done: v.number() }),
  change: v.strictObject({ done: v.number(), result: v.optional(v.string()) }),
  reasons: { busy: 'conflict' },
  description: 'demo'
})

/** Abonniert eine Arbeit, die der Test Schritt für Schritt führt. */
async function working(streamBufferBytes?: number) {
  const over = deferred<{ last: Said } | { reason: 'busy' }>()
  const begun = vi.fn()
  let step: (value: { done: number }) => void = () => undefined
  const allowed = () => ({ ok: true, level: 'control' }) as const
  const gate = createAgentApiGate({
    operations: [demo] as const,
    handlers: {
      'demo.work': {
        scope: callerScope,
        open: () =>
          workStream<{ done: number }, Said, { reason: 'busy' }>((report) => {
            step = report
            begun()
            return over.promise
          })
      }
    },
    access: { check: allowed, peek: allowed, onChange: () => ({ dispose: () => {} }) },
    ...(streamBufferBytes !== undefined && { streamBufferBytes })
  })
  const gone = new AbortController()
  const opened = gate.subscribe({ operation: 'demo.work', caller: codex, input: {}, signal: gone.signal })
  await vi.waitFor(() => expect(begun).toHaveBeenCalled())
  return { over, opened, gone, step: (done: number) => step({ done }) }
}

async function rest(stream: Awaited<Awaited<ReturnType<typeof working>>['opened']>): Promise<StreamElement[]> {
  if ('reason' in stream) throw new Error(stream.reason)
  const all: StreamElement[] = []
  for await (const element of stream) all.push(element)
  return all
}
const values = (all: readonly StreamElement[]) =>
  all.map((one) => ('snapshot' in one ? one.snapshot : 'change' in one ? one.change : one))

describe('workStream', () => {
  it('Stand, jeder Schritt, Ergebnis, Ende', async () => {
    const { over, opened, step } = await working()
    step(0)
    const stream = await opened
    if ('reason' in stream) throw new Error(stream.reason)
    const reading = rest(stream)
    step(1)
    over.resolve({ last: { done: 1, result: 'fertig' } })
    const all = values(await reading)
    expect(all.slice(-2)).toEqual([{ done: 1, result: 'fertig' }, { ended: true }])
    expect(all[0]).toMatchObject({ done: expect.any(Number) as number })
    expect(all.filter((one) => 'result' in (one as object))).toHaveLength(1)
  })

  it('ist sie schon vorbei, bevor jemand liest, kommt das Ergebnis nach dem Stand', async () => {
    const { over, opened, step } = await working()
    step(0)
    const stream = await opened
    step(1)
    over.resolve({ last: { done: 1, result: 'fertig' } })
    await new Promise((resolve) => setTimeout(resolve))
    expect(values(await rest(stream))).toEqual([{ done: 1 }, { done: 1, result: 'fertig' }, { ended: true }])
  })

  it('fällt der Leser zurück, bekommt er einen neuen Stand und das Ergebnis trotzdem', async () => {
    const { over, opened, step } = await working(120)
    step(0)
    const stream = await opened
    if ('reason' in stream) throw new Error(stream.reason)
    const elements = stream[Symbol.asyncIterator]()
    expect((await elements.next()).value).toMatchObject({ snapshot: { done: 0 } })
    for (let done = 1; done <= 20; done++) step(done)
    over.resolve({ last: { done: 20, result: 'fertig' } })
    await new Promise((resolve) => setTimeout(resolve))
    expect((await elements.next()).value).toMatchObject({ missed: true, snapshot: { done: 20 } })
    expect((await elements.next()).value).toMatchObject({ change: { result: 'fertig' } })
    expect((await elements.next()).value).toEqual({ ended: true })
  })

  it('lehnt sie vor dem ersten Schritt ab, ist das der Grund des Aufrufs; wirft sie danach, endet der Strom damit', async () => {
    const refused = await working()
    refused.over.resolve({ reason: 'busy' })
    expect(await refused.opened).toEqual({ reason: 'busy' })

    const early = await working()
    early.over.resolve(Promise.reject(new Error('kaputt')) as never)
    expect(await early.opened).toEqual({ reason: 'operation-failed' })

    const { over, opened, step } = await working()
    step(0)
    const stream = await opened
    over.resolve(Promise.reject(new Error('kaputt')) as never)
    await new Promise((resolve) => setTimeout(resolve))
    expect(values(await rest(stream))).toEqual([{ done: 0 }, { reason: 'operation-failed' }])
  })
})
