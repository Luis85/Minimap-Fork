/**
 * Was ruht, nennt den Grund, der stimmt: auch eine Nachricht, die selbst weiterkönnte und nur hinter einer anderen
 * steht (AG2).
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
      { chat: 'c1', message: 'm2', state: 'queued', halted: 'earlier-window-closed' }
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
