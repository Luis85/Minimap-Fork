/**
 * Was ruht, nennt den Grund, der stimmt: auch eine Nachricht, die selbst weiterkönnte und nur hinter einer anderen
 * steht (AG2) oder deren Fenster während einer Sperre öffnet (AG3).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

type Bench = ReturnType<typeof agentBench>
const WORKTREE = absolutePath('/projects/demo-worktree')
const DAY = 24 * 60 * 60_000
const settle = () => vi.advanceTimersByTimeAsync(0)

function started(): Bench {
  const bench = agentBench()
  bench.state.hidesAnswered = true
  return bench
}
const work = async (bench: Bench) => (await bench.overview())?.work

describe('Hinter einer Nachricht, die auf ihr geschlossenes Fenster wartet (AG2)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  /** m0 und m2 kommen aus dem Hauptordner, m1 aus dem Worktree, dessen Fenster schließt, während m0 läuft. */
  async function behind() {
    const bench = started()
    bench.runtime.environmentOpened(ROOT)
    const window = bench.runtime.environmentOpened(WORKTREE)
    for (const [id, from] of Object.entries({ m0: ROOT, m1: WORKTREE, m2: ROOT })) bench.write(id, 'Frage', 'c1', from)
    await settle()
    window.dispose()
    return bench
  }

  it('nennt eine Nachricht aus einem offenen Fenster, worauf sie wartet, aber nicht ihr eigenes Fenster', async () => {
    const bench = await behind()
    // Solange m0 läuft, wartet m2 darauf.
    expect((await work(bench))!.at(-1)).toEqual({ chat: 'c1', message: 'm2', state: 'queued' })
    bench.turns[0]!.finish(answer('Null'))
    await vi.advanceTimersByTimeAsync(DAY)
    expect(await work(bench)).toEqual([
      { chat: 'c1', message: 'm1', state: 'queued', halted: 'window-closed', stoppable: true },
      { chat: 'c1', message: 'm2', state: 'queued', halted: 'other-window-closed' }
    ])
  })

  it('nennt den Grund nicht mehr, sobald das Fenster wieder offen oder die andere abgebrochen ist', async () => {
    for (const ends of ['open', 'stop'] as const) {
      const bench = await behind()
      bench.turns[0]!.finish(answer('Null'))
      await settle()
      if (ends === 'open') bench.runtime.environmentOpened(WORKTREE)
      else bench.runtime.stop(ROOT, { agent: 'assistant', chat: 'c1', message: 'm1' })
      await settle()
      const open = (await work(bench))!.filter(({ state }) => state !== 'canceled')
      expect(
        open.some(({ halted }) => halted),
        ends
      ).toBe(false)
      expect(open[0], ends).toMatchObject({ state: 'running' })
    }
  })
})

describe('Vor einer Nachricht, die auf ihr geschlossenes Fenster wartet (AG5)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('nennt die ältere einen Grund, der nichts über die Reihenfolge sagt', async () => {
    const bench = started()
    const main = bench.runtime.environmentOpened(ROOT)
    // Der Worktree ist zu: m1 bleibt ungelesen, m2 und m3 sind später geschrieben, aber früher dran.
    for (const [id, from] of Object.entries({ m1: WORKTREE, m2: ROOT, m3: ROOT })) bench.write(id, 'Frage', 'c1', from)
    await settle()
    main.dispose()
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    bench.turns[0]!.finish(answer('Zwei'))
    await vi.advanceTimersByTimeAsync(DAY)
    const [overview] = await bench.runtime.overview(WORKTREE)
    expect(overview!.work).toEqual([
      { chat: 'c1', message: 'm3', state: 'queued', halted: 'window-closed', stoppable: true },
      { chat: 'c1', message: 'm1', state: 'queued', halted: 'other-window-closed' }
    ])
  })
})

describe('Das Fenster öffnet zum ersten Mal, während eine Sperre liegt (AG3)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  /** Nur der Hauptordner ist offen; m0 kommt aus dem Worktree, dessen Fenster diese Laufzeit noch nie sah. */
  async function waiting() {
    const bench = started()
    bench.runtime.environmentOpened(ROOT)
    await settle()
    bench.write('m0', 'Frage', 'c1', WORKTREE)
    await settle()
    expect(await work(bench)).toEqual([{ chat: 'c1', message: 'm0', state: 'queued', halted: 'window-closed' }])
    return bench
  }

  it('nennt auch im Hauptordner die Sperre und läuft danach von selbst', async () => {
    const bench = await waiting()
    bench.state.unsure = true
    bench.runtime.environmentOpened(WORKTREE)
    await vi.advanceTimersByTimeAsync(DAY)
    expect(await work(bench)).toEqual([{ chat: 'c1', message: 'm0', state: 'queued', halted: 'delivery-waiting' }])
    expect(await bench.overview()).toMatchObject({ status: 'halted', halted: 'delivery-waiting' })
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(1_000)
    expect(bench.turns.map(({ input }) => input.cwd)).toEqual([WORKTREE])
    await vi.advanceTimersByTimeAsync(5 * 60_000)
    expect(bench.turns).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('läuft gleich, wenn nur der Worktree selbst gesperrt ist', async () => {
    const bench = await waiting()
    bench.chats.rootOf.mockImplementation(async (at) => (at === WORKTREE ? { reason: 'unavailable' } : ROOT))
    bench.runtime.environmentOpened(WORKTREE)
    await settle()
    expect(bench.turns.map(({ input }) => input.cwd)).toEqual([WORKTREE])
  })

  it('weckt niemanden, der nicht auf dieses Fenster wartet', async () => {
    const bench = started()
    bench.runtime.environmentOpened(ROOT)
    await settle()
    const asked = bench.chats.open.mock.calls.length
    bench.state.unsure = true
    bench.runtime.environmentOpened(WORKTREE)
    await vi.advanceTimersByTimeAsync(DAY)
    expect(await bench.overview()).not.toHaveProperty('halted')
    expect(bench.chats.open).toHaveBeenCalledTimes(asked)
  })
})

describe('Eine Antwort, die erst ein Projektprofil und dann eine Sperre aufhält (M2-24)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it.each([false, true])('nennt die Sperre, auch hinter ihr im Chat; Inbox pausiert: %s', async (paused) => {
    const bench = started()
    bench.runtime.environmentOpened(ROOT)
    bench.write('m0')
    bench.write('m1')
    await settle()
    bench.state.profile = true
    bench.turns[0]!.finish(answer('Null'))
    await settle()
    // Das Profil ist wieder weg, eine Übersicht sieht es; bevor der Agent selbst nachsieht, beginnt die Sperre.
    bench.state.profile = false
    await bench.overview()
    bench.state.unsure = true
    bench.pause(paused)
    await vi.advanceTimersByTimeAsync(DAY)
    expect(await work(bench)).toEqual([
      { chat: 'c1', message: 'm0', state: 'queued', halted: 'delivery-waiting' },
      { chat: 'c1', message: 'm1', state: 'queued', halted: paused ? 'inbox-paused' : 'delivery-waiting' }
    ])
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(60_000)
    expect(bench.replies.map(({ text }) => text)).toEqual(['Null'])
  })
})

describe('In zufälligen Folgen von Fenstern, Sperren, Nachrichten und Antworten (AG2, AG3)', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  /** Fenster des Hauptordners offen; der Rest geschieht, wie `next` es würfelt. */
  function randomBench(next: (below: number) => number) {
    const bench = started()
    bench.runtime.environmentOpened(ROOT)
    let window: { dispose(): void } | undefined
    const from = new Map<string, unknown>()
    const finish = () => bench.turns.forEach((turn) => turn.finish(answer('Gedacht')))
    const toggle = () => {
      if (window) window = void window.dispose()
      else window = bench.runtime.environmentOpened(WORKTREE)
    }
    const write = () => {
      const [id, environment] = [`m${from.size}`, next(2) ? ROOT : WORKTREE]
      from.set(id, environment)
      bench.write(id, 'Frage', `c${next(2)}`, environment)
    }
    const steps = [toggle, write, write, finish, () => void (bench.state.unsure = !bench.state.unsure), settle]
    return {
      ...{ bench, from, finish },
      async play(count: number) {
        for (let step = 0; step < count; step++) {
          await steps[next(steps.length)]!()
          if (next(2)) await settle()
        }
      },
      openAll: () => void (window ??= bench.runtime.environmentOpened(WORKTREE)),
      /** Stimmt dieser Grund an dieser Nachricht? */
      isTrue: (id: string, halted: string | undefined): boolean =>
        halted === 'delivery-waiting'
          ? bench.state.unsure
          : !window && halted === (from.get(id) === ROOT ? 'other-window-closed' : 'window-closed')
    }
  }

  /** Was gerade wartet, ohne dass in seinem Chat etwas läuft oder obwohl es einen Grund nennt. */
  async function resting(bench: Bench) {
    const all = (await work(bench)) ?? []
    const running = new Set(all.flatMap(({ chat, state }) => (state === 'running' ? [chat] : [])))
    return all.filter(({ chat, state, halted }) => state === 'queued' && (halted || !running.has(chat)))
  }

  it('nennt alles, was ruht, den zutreffenden Grund, und am Ende ist alles beantwortet', async () => {
    let state = 3
    const next = (below: number) => (state = (state * 48_271) % 2_147_483_647) % below
    for (let run = 0; run < 120; run++) {
      const { bench, from, finish, play, openAll, isTrue } = randomBench(next)
      await play(12)
      await vi.advanceTimersByTimeAsync(60 * 60_000)
      const wrong = (await resting(bench)).filter(({ message, halted }) => !isTrue(message, halted))
      expect(wrong, `Lauf ${run}`).toEqual([])
      bench.state.unsure = false
      openAll()
      for (let turn = 0; turn < from.size + 1; turn++) {
        await vi.advanceTimersByTimeAsync(5 * 60_000)
        finish()
      }
      await settle()
      expect(new Set(bench.replies.map(({ message }) => message)).size, `Lauf ${run}`).toBe(from.size)
      expect(vi.getTimerCount(), `Lauf ${run}`).toBe(0)
    }
  })
})
