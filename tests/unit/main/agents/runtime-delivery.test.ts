/**
 * Eine Antwort, die der Chat gerade nicht annimmt, etwa weil während des Schreibens ein Commit begann: Sie wartet und geht
 * mit demselben Schlüssel und Text noch einmal hinaus, statt als gescheitert zu gelten (AGENT-31).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

type Bench = ReturnType<typeof agentBench>
const settle = () => vi.advanceTimersByTimeAsync(0)
const MINUTE = 60_000
const work = async (bench: Bench) => (await bench.overview())?.work?.map(({ message, state }) => [message, state])
/** Was an einer Antwort steht, die eine Sperre länger aufhält. */
const waits = { state: 'queued', halted: 'delivery-waiting' }
const texts = (bench: Bench) => bench.replies.map(({ text }) => text)

/** Der Gedanke zu `m1` ist fertig, und der Chat nimmt die Antwort gerade nicht an. */
async function refused(): Promise<{ bench: Bench; window: { dispose(): void } }> {
  const bench = agentBench()
  const window = bench.runtime.environmentOpened(ROOT)
  bench.write('m1')
  await settle()
  bench.state.refuse = 'unavailable'
  bench.turns[0]!.finish(answer('Eins'))
  await settle()
  expect(bench.chats.reply).toHaveBeenCalledTimes(1)
  return { bench, window }
}

describe('Antwort gerade nicht zuzustellen', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('wartet und geht von selbst mit demselben Schlüssel und Text hinaus, einmal', async () => {
    const { bench } = await refused()
    expect(await work(bench)).toEqual([['m1', 'queued']])
    expect(await bench.overview()).toMatchObject({ status: 'waiting' })
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await work(bench)).toEqual([['m1', 'queued']])
    bench.state.refuse = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual(['Eins'])
    expect(new Set(bench.chats.reply.mock.calls.map(([, , { key, text }]) => `${key} ${text}`)).size).toBe(1)
    expect(await work(bench)).toBeUndefined()
    expect(bench.turns).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('geht nach einem Neustart hinaus, ohne neuen Gedanken', async () => {
    const { bench } = await refused()
    bench.runtime.dispose()
    bench.state.refuse = undefined
    bench.restart().environmentOpened(ROOT)
    await settle()
    expect(texts(bench)).toEqual(['Eins'])
    expect(await work(bench)).toBeUndefined()
    expect(bench.turns).toHaveLength(1)
  })

  it('lässt sich nicht stoppen und kommt auch in einer Pause und nach dem Notstopp an', async () => {
    const { bench } = await refused()
    expect(bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })).toBe(false)
    bench.emergency()
    bench.write('m2')
    await settle()
    expect(await work(bench)).toEqual([
      ['m1', 'queued'],
      ['m2', 'queued']
    ])
    bench.state.refuse = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual(['Eins'])
    expect(bench.turns).toHaveLength(1)
    bench.pause(false)
    await settle()
    expect(bench.turns).toHaveLength(2)
  })

  it('nennt an der wartenden Antwort keine Pause, denn auf die wartet sie nicht (M2-23)', async () => {
    const { bench } = await refused()
    bench.pause(true)
    bench.write('m2')
    await settle()
    const [reply, next] = (await bench.overview())!.work!
    expect(reply).toEqual({ chat: 'c1', message: 'm1', state: 'queued' })
    expect(next).toMatchObject({ message: 'm2', state: 'queued', halted: 'inbox-paused' })
  })

  it('nennt den Grund, sobald auch der nächste Versuch scheitert, und nicht länger (M2-24)', async () => {
    const { bench } = await refused()
    expect((await bench.overview())!.work).toEqual([{ chat: 'c1', message: 'm1', state: 'queued' }])
    bench.changed.mockClear()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(bench.changed).toHaveBeenCalled()
    expect(await bench.overview()).toMatchObject({ status: 'waiting', work: [{ message: 'm1', ...waits }] })
    bench.state.refuse = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await work(bench)).toBeUndefined()
  })

  it('fragt auch nach einem Tag weiter und schickt sie hinaus, sobald es geht, ohne ein Ereignis (M2-24)', async () => {
    for (const block of [{ refuse: 'unavailable' as const }, { refuse: undefined, unsure: true }]) {
      const { bench } = await refused()
      Object.assign(bench.state, block)
      await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
      // Höchstens alle 30 s.
      expect(bench.chats.rootOf.mock.calls.length).toBeLessThan(10_000)
      expect((await bench.overview())!.work).toEqual([{ chat: 'c1', message: 'm1', ...waits }])
      Object.assign(bench.state, { refuse: undefined, unsure: false })
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(texts(bench)).toEqual(['Eins'])
      expect(vi.getTimerCount()).toBe(0)
      bench.runtime.dispose()
    }
  })

  it('fragt auch weiter, wenn inzwischen ein anderer Prozess in den Chat schreibt', async () => {
    const { bench } = await refused()
    bench.chats.rootOf.mockResolvedValue(undefined)
    await vi.advanceTimersByTimeAsync(MINUTE)
    bench.chats.rootOf.mockResolvedValue(ROOT)
    bench.state.refuse = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual(['Eins'])
  })

  it('lässt beim Schließen des Fensters keinen Zeitgeber übrig und holt sie beim nächsten Öffnen nach', async () => {
    const { bench, window } = await refused()
    expect(vi.getTimerCount()).toBe(1)
    window.dispose()
    expect(vi.getTimerCount()).toBe(0)
    bench.state.refuse = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual([])
    bench.runtime.environmentOpened(ROOT)
    await settle()
    expect(texts(bench)).toEqual(['Eins'])
  })

  it('lässt einen endgültigen Grund endgültig', async () => {
    const { bench } = await refused()
    bench.state.refuse = 'chat-archived'
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await bench.overview()).toMatchObject({ status: 'delivery-failed', fault: 'chat-archived' })
    expect(await work(bench)).toEqual([['m1', 'failed']])
    bench.state.refuse = undefined
    bench.write('m2', 'Und?', 'c2')
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual([])
  })
})
