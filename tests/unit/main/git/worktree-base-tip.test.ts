import { describe, expect, it, vi } from 'vitest'
import { baseTips, behindOf, stateOf, type AheadCache } from '@src/main/git/worktree-list'
import type { WorktreeEntry } from '@src/shared/git/worktree-output'
import { fakeGitCli, gitOutput } from '../../../fakes/git-cli'
import { CLEAN } from './worktree-watch-fakes'

const entry = { path: '/repo.worktrees/a', branch: 'minimap/a', head: 'aaaa', locked: false } as WorktreeEntry
const main = { path: '/repo', branch: 'main', head: 'mmmm', locked: false } as WorktreeEntry

/** Zwei Zahlen (voraus, zurück) je Blick gegen `base`, mit demselben Gedächtnis wie der Beobachter. */
function looks(base: string, tip: () => string) {
  const answer = () => (tip() ? gitOutput(tip() + '\n') : gitOutput('', 1))
  const cli = fakeGitCli({
    status: CLEAN,
    countCommits: gitOutput('2\n'),
    committedPaths: gitOutput('src/a.ts\0'),
    sameContent: gitOutput('', 1),
    remoteTip: answer,
    workflowTip: answer
  })
  const cache: AheadCache = new Map()
  const memory = { recall: () => ({ hadCommits: false }), rememberCommits: vi.fn() } as never
  return {
    calls: (command: string) => cli.calls.filter((call) => call.command === command).length,
    async look() {
      const inputs = { environmentPath: '/repo', main, cli, memory, cache, tipOf: baseTips('/repo', cli) }
      const { state } = await stateOf(entry, true, base, inputs)
      return { state, behind: await behindOf(entry, base, state, inputs) }
    }
  }
}

describe('Zahlen gegen eine Basis, die nicht der Branch des Hauptordners ist (remote-control/350)', () => {
  it.each(['origin/main', 'feature/x'])('%s: zählt nur neu, wenn sich die Basis bewegt', async (base) => {
    let tip = 'b1'
    const { look, calls } = looks(base, () => tip)
    const first = await look()
    expect(first).toEqual({ state: { kind: 'ahead', commits: 2 }, behind: 2 })
    expect(await look()).toEqual(first)
    expect(calls('countCommits')).toBe(2)
    tip = 'b2'
    await look()
    expect(calls('countCommits')).toBe(4)
  })

  it('ein fester Commit braucht keine Frage nach seinem Stand', async () => {
    const { look, calls } = looks('c'.repeat(40), () => '')
    await look()
    await look()
    expect(calls('countCommits')).toBe(2)
    expect(calls('remoteTip') + calls('workflowTip')).toBe(0)
  })

  it('nennt Git keinen Stand, zählt jeder Blick neu', async () => {
    const { look, calls } = looks('origin/weg', () => '')
    await look()
    await look()
    expect(calls('countCommits')).toBe(4)
  })
})
