/** Was ein Fenster erfährt, solange Git nicht antwortet (workflow-board/77): ein Wort, und das Board weiter nichts. */
import { expect, it, vi } from 'vitest'
import { createWorktreeFollowing } from '@src/main/git/worktree-follow'

type Listener = Parameters<Parameters<typeof createWorktreeFollowing>[0]['start']>[1]

it('ein Blick ohne Ergebnis heißt `silent`, auch für den nächsten Zuhörer; bekannt sind die Worktrees erst danach', () => {
  let look: Listener | undefined
  const following = createWorktreeFollowing({
    platform: 'posix',
    start: (_path, listener) => ((look = listener), { now: () => {}, touched: () => {}, close: () => {} }),
    rootsNow: () => {},
    rootsChanged: () => {},
    unchanged: () => {}
  })
  const [first, second] = [vi.fn(), vi.fn()]
  const heard = vi.fn()
  following.onViewsChanged(heard)
  following.follow('/repo', { seen: first })
  expect(first).not.toHaveBeenCalled()
  look!.looked()
  look!.looked()
  expect(first.mock.calls).toEqual([[[], 'silent']])
  following.follow('/repo', { seen: second })
  expect(second.mock.calls).toEqual([[[], 'silent']])
  expect(following.hasViews('/repo')).toBe(false)
  expect(heard).not.toHaveBeenCalled()
  look!.show([], 'git', { changed: {}, committed: {} })
  look!.looked()
  expect(first.mock.calls.at(-1)).toEqual([[], 'git'])
  expect(following.hasViews('/repo')).toBe(true)
})
