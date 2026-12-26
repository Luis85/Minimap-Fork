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

/** Nimmt der Chat nur gerade keine Antwort an, und alles andere geht? */
const onlyRefuses = ({ state }: Bench) => state.refuse && !state.unsure && !state.unreadable && !state.profile
/** Was ruht, ohne einen Grund zu nennen, obwohl in seinem Chat kein Gedanke läuft. */
async function silent(bench: Bench) {
  const seen = (await bench.overview())!.work ?? []
  const busy = new Set(seen.flatMap(({ state, chat }) => (state === 'running' ? [chat] : [])))
  return seen.filter(({ state, halted, chat }) => state === 'queued' && !halted && !busy.has(chat))
}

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

  it.each([
    ['gescheitert', { state: 'failed', fault: 'rate-limited' }, 'brain-failed'],
    ['gestoppt', { state: 'canceled' }, 'waiting'],
    ['gelungen', { state: 'queued' }, 'waiting']
  ] as const)(
    'nennt die Sperre auch, wenn der Gedanke %s ist, und an der nächsten Nachricht dahinter (L1)',
    async (_end, first, status) => {
      const bench = agentBench()
      bench.runtime.environmentOpened(ROOT)
      bench.write('m1')
      bench.write('m2')
      await settle()
      bench.state.refuse = 'unavailable'
      if (first.state === 'failed') bench.turns[0]!.finish({ kind: 'failure', reason: 'rate-limited' })
      else if (first.state === 'queued') bench.turns[0]!.finish(answer('Eins'))
      else bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })
      await vi.advanceTimersByTimeAsync(20 * MINUTE)
      const seen = (await bench.overview())!
      expect(seen).toMatchObject({ status })
      expect(seen.work).toHaveLength(2)
      expect(seen.work).toContainEqual({ chat: 'c1', message: 'm1', ...first, halted: 'delivery-waiting' })
      expect(seen.work).toContainEqual({ chat: 'c1', message: 'm2', ...waits })
      bench.state.refuse = undefined
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(bench.turns).toHaveLength(2)
      expect(JSON.stringify((await bench.overview())!.work)).not.toContain('halted')
    }
  )

  it('nennt sie nicht in einem anderen Chat und nicht hinter einem Gedanken, der läuft (L1)', async () => {
    const { bench } = await refused()
    bench.write('m2')
    bench.write('m3')
    bench.write('n1', 'Und hier?', 'c2')
    bench.write('n2', 'Und dann?', 'c2')
    await vi.advanceTimersByTimeAsync(20 * MINUTE)
    const halts = (await bench.overview())!.work!.map(({ message, state, halted }) => [message, state, halted])
    expect(halts).toEqual([
      ['m1', 'queued', 'delivery-waiting'],
      ['m2', 'running', undefined],
      ['m3', 'queued', undefined],
      ['n1', 'running', undefined],
      ['n2', 'queued', undefined]
    ])
  })

  it('nennt in zufälligen Folgen von Sperren jedes Ruhen mit Grund und liefert danach von selbst alles aus (L1 bis L3)', async () => {
    let seed = 11
    const next = (below: number) => (seed = (seed * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 30; run++) {
      const bench = agentBench()
      const { state } = bench
      state.hidesAnswered = true
      let window = bench.runtime.environmentOpened(ROOT)
      const [written, ended]: [string[], Set<unknown>] = [[], new Set()]
      const end = () => {
        const turn = bench.turns.find((one) => !ended.has(one))
        if (!turn) return false
        ended.add(turn)
        turn.finish(next(2) ? answer('Ja') : { kind: 'failure', reason: 'rate-limited' })
        return true
      }
      const steps = [
        () => void (state.unsure = !state.unsure),
        () => void (state.unreadable = !state.unreadable),
        () => void (state.refuse = state.refuse ? undefined : 'unavailable'),
        () => {
          state.profile = !state.profile
          bench.runtime.messageReceived(ROOT)
        },
        () => bench.write(`${written.push('')}`, 'Und?', `c${next(2)}`),
        () => bench.write(`${written.push('')}`, 'Und?', `c${next(2)}`),
        end,
        end,
        () => vi.advanceTimersByTimeAsync(next(180) * MINUTE),
        () => {
          window.dispose()
          expect(vi.getTimerCount(), `Lauf ${run}`).toBe(0)
          window = bench.runtime.environmentOpened(ROOT)
        }
      ]
      for (let step = 0; step < 25; step++) {
        await steps[next(steps.length)]!()
        await settle()
        if (step % 5 || !onlyRefuses(bench)) continue
        // Länger als der seltenste Abstand: Jetzt steht fest, was ruht.
        await vi.advanceTimersByTimeAsync(6 * MINUTE)
        expect(await silent(bench), `Lauf ${run}, Schritt ${step}`).toEqual([])
      }
      if (state.profile) {
        state.profile = false
        bench.runtime.messageReceived(ROOT)
        await settle()
      }
      // Zuletzt eine lange Sperre, in die niemand sieht; sie fällt, ohne dass es jemand meldet.
      state[next(2) ? 'unsure' : 'unreadable'] = true
      bench.write(`${written.push('')}`, 'Und?', `c${next(2)}`)
      await vi.advanceTimersByTimeAsync(180 * MINUTE)
      Object.assign(state, { unsure: false, unreadable: false, refuse: undefined })
      await vi.advanceTimersByTimeAsync(5 * MINUTE)
      while (end()) await settle()
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(new Set(bench.replies.map(({ message }) => message)).size, `Lauf ${run}`).toBe(written.length)
      expect(JSON.stringify(await bench.overview()), `Lauf ${run}`).not.toContain('halted')
      expect(vi.getTimerCount(), `Lauf ${run}`).toBe(0)
      bench.runtime.dispose()
    }
  }, 60_000)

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
