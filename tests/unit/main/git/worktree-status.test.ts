import { describe, expect, it, vi } from 'vitest'
import { createStatusMemory, LONGEST_MS, type WorktreeStatus } from '@src/main/git/worktree-status'
import type { WorktreeEntry } from '@src/shared/git/worktree-output'

const entry = (path: string, head = 'a'): WorktreeEntry => ({ path, head, branch: 'x' }) as WorktreeEntry
const status = (...paths: string[]): WorktreeStatus => ({ changes: paths.length, paths })

/** Ein Gedächtnis mit gestellter Uhr; `look` sieht einen Worktree an und sagt, ob dabei gefragt wurde. */
function memory() {
  let time = 1_000_000
  let answer: WorktreeStatus = status()
  const statuses = createStatusMemory(() => time)
  const ask = vi.fn(async () => answer)
  return {
    statuses,
    wait: (ms: number) => (time += ms),
    answers: (next: WorktreeStatus) => (answer = next),
    async look(one = entry('/a')) {
      ask.mockClear()
      const seen = await statuses.of(one, ask)
      return { asked: ask.mock.calls.length === 1, seen }
    }
  }
}

describe('createStatusMemory', () => {
  it('fragt ohne Anlass nicht wieder, spätestens aber nach fünf Minuten', async () => {
    const { look, wait } = memory()
    expect((await look()).asked).toBe(true)
    wait(20_000)
    expect(await look()).toEqual({ asked: false, seen: status() })
    wait(LONGEST_MS)
    expect((await look()).asked).toBe(true)
  })

  it('ein anderer Commit und ein Hinweis fragen neu, ein Hinweis nur in seinem Worktree', async () => {
    const { look, statuses } = memory()
    await look()
    await look(entry('/b'))
    expect((await look(entry('/a', 'b'))).asked).toBe(true)
    statuses.touch(['/b'])
    expect((await look(entry('/b'))).asked).toBe(true)
    expect((await look(entry('/a', 'b'))).asked).toBe(true) // eben geändert: noch lebhaft
  })

  it('nach einer Änderung fragt es erst bei jedem Blick, dann immer seltener', async () => {
    const { look, wait, answers, statuses } = memory()
    await look()
    answers(status('neu.ts'))
    statuses.touch(['/a'])
    expect((await look()).seen).toEqual(status('neu.ts'))
    wait(20_000)
    expect((await look()).asked).toBe(true)
    wait(100_000)
    expect((await look()).asked).toBe(true)
    wait(20_000)
    expect((await look()).asked).toBe(false)
    wait(20_000)
    expect((await look()).asked).toBe(true)
  })

  it('sieht jemand hin, fragt es überall genau einmal', async () => {
    const { look, statuses } = memory()
    await look()
    statuses.askAll()
    expect((await look()).asked).toBe(true)
    expect((await look()).asked).toBe(false)
  })

  it('ein Hinweis während der Frage gilt für die nächste', async () => {
    const { look, statuses } = memory()
    await look()
    statuses.askAll()
    await statuses.of(entry('/a'), async () => {
      statuses.askAll()
      return status()
    })
    expect((await look()).asked).toBe(true)
  })

  it('ein Fehler wird nie gemerkt', async () => {
    const { look, answers } = memory()
    answers(null)
    expect(await look()).toEqual({ asked: true, seen: null })
    expect((await look()).asked).toBe(true)
  })
})
