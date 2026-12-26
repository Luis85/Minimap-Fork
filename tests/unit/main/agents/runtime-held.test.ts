/**
 * Ein Chat, den gerade niemand lesen kann, etwa weil ein Programm seine Dateien hält: Was darin wartet, nennt den Grund
 * und geht nach der Freigabe von selbst weiter; die anderen Chats laufen, und das erneute Fragen wird seltener (AG4).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

type Bench = ReturnType<typeof agentBench>
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const settle = () => vi.advanceTimersByTimeAsync(0)
const work = async (bench: Bench) => (await bench.overview())?.work
const locked = { state: 'queued', halted: 'delivery-waiting' }

function started(): Bench {
  const bench = agentBench()
  bench.state.hidesAnswered = true
  bench.runtime.environmentOpened(ROOT)
  return bench
}

describe('Ein Chat, den gerade niemand lesen kann', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('hält eine neue Nachricht mit Grund, liest sie danach ohne Ereignis und lässt die anderen Chats laufen', async () => {
    const bench = started()
    bench.state.heldChats = ['c1']
    bench.write('m1')
    bench.write('n1', 'Und hier?', 'c2')
    await settle()
    // Unter einer Sekunde zeigt es niemand.
    expect(await work(bench)).toEqual([
      { chat: 'c2', message: 'n1', state: 'running' },
      { chat: 'c1', message: 'm1', state: 'queued' }
    ])
    bench.turns[0]!.finish(answer('Hier'))
    await vi.advanceTimersByTimeAsync(48 * HOUR)
    expect(bench.replies.map(({ message }) => message)).toEqual(['n1'])
    expect(await bench.overview()).toMatchObject({
      status: 'waiting',
      work: [{ chat: 'c1', message: 'm1', ...locked }]
    })
    expect(await bench.overview()).not.toHaveProperty('halted')
    // Dicht nur am Anfang, danach alle fünf Minuten.
    expect(bench.chats.open.mock.calls.length).toBeLessThan(800)
    bench.state.heldChats = []
    await vi.advanceTimersByTimeAsync(5 * MINUTE)
    expect(bench.turns).toHaveLength(2)
    bench.turns[1]!.finish(answer('Jetzt'))
    await settle()
    expect(bench.replies.map(({ message }) => message)).toEqual(['n1', 'm1'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('nennt an einer Antwort den Grund weiter, während andere Chats Antworten annehmen, und fragt nicht dichter', async () => {
    const bench = started()
    bench.write('m1')
    await settle()
    bench.state.heldChats = ['c1']
    bench.turns[0]!.finish(answer('Eins'))
    await vi.advanceTimersByTimeAsync(10 * MINUTE)
    for (let at = 0; at < 5; at++) {
      bench.chats.reply.mockClear()
      bench.write(`n${at}`, 'Und hier?', 'c2')
      await settle()
      bench.turns.at(-1)!.finish(answer('Hier'))
      await settle()
      expect(await work(bench), `nach n${at}`).toEqual([{ chat: 'c1', message: 'm1', ...locked }])
      await vi.advanceTimersByTimeAsync(10 * MINUTE)
      expect(bench.chats.reply.mock.calls.length, `nach n${at}`).toBeLessThan(30)
    }
    bench.state.heldChats = []
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.replies.filter(({ message }) => message === 'm1')).toHaveLength(1)
    expect(await work(bench)).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('hört mit dem Fenster auf zu fragen', async () => {
    const bench = agentBench()
    const window = bench.runtime.environmentOpened(ROOT)
    bench.state.heldChats = ['c1']
    bench.write('m1')
    await vi.advanceTimersByTimeAsync(HOUR)
    window.dispose()
    await settle()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('beantwortet in zufälligen Folgen am Ende jede Nachricht einmal und nennt bis dahin den wahren Grund', async () => {
    let state = 17
    const next = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 60; run++) {
      const bench = started()
      let count = 0
      const finish = () => bench.turns.forEach((turn) => turn.finish(answer('Ja')))
      const hold = () => {
        const chat = `c${next(3)}`
        const { heldChats } = bench.state
        bench.state.heldChats = heldChats.includes(chat)
          ? heldChats.filter((one) => one !== chat)
          : [...heldChats, chat]
      }
      const steps = [
        ...[hold, hold, finish],
        () => bench.write(`m${count++}`, 'Frage', `c${next(3)}`),
        () => void (bench.state.unsure = !bench.state.unsure),
        () => bench.pause(!bench.state.paused),
        () => vi.advanceTimersByTimeAsync(next(90) * MINUTE)
      ]
      for (let step = 0; step < 14; step++) {
        await steps[next(steps.length)]!()
        if (next(2)) await settle()
      }
      await vi.advanceTimersByTimeAsync(6 * MINUTE)
      const seen = (await work(bench)) ?? []
      const busy = new Set(seen.flatMap(({ chat, state: at }) => (at === 'running' ? [chat] : [])))
      const isTrue = ({ chat, halted }: (typeof seen)[number]) =>
        halted === 'inbox-paused'
          ? bench.state.paused
          : halted === 'delivery-waiting' && (bench.state.unsure || bench.state.heldChats.includes(chat))
      const wrong = seen.filter((one) => one.state === 'queued' && !busy.has(one.chat) && !isTrue(one))
      expect(wrong, `Lauf ${run}`).toEqual([])
      Object.assign(bench.state, { heldChats: [], unsure: false })
      bench.pause(false)
      for (let turn = 0; turn <= count; turn++) {
        await vi.advanceTimersByTimeAsync(5 * MINUTE)
        finish()
      }
      await settle()
      const answered = bench.replies.map(({ message }) => message)
      expect([...answered].sort(), `Lauf ${run}`).toEqual(Array.from({ length: count }, (_, at) => `m${at}`).sort())
      expect(vi.getTimerCount(), `Lauf ${run}`).toBe(0)
    }
  })
})
