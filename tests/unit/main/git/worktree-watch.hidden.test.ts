/** Der Beobachter, wenn Git einen Worktree verschweigt (worktree-management/36): zeigen, was da ist, nichts vergessen. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { hidesWorktrees } from '@src/main/git/worktree-list'
import { createWorktrees } from '@src/main/git/worktree-watch'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { fakeAppData } from '@tests/fakes/app-data'
import { fakeGitCli } from '../../../fakes/git-cli'
import { CLEAN, folders, HEAD, listing, VERSION } from './worktree-watch-fakes'

const A = '/repo.worktrees/a'
const B = '/repo.worktrees/b'

async function setup() {
  const both = listing([
    { path: A, branch: 'anders' },
    { path: B, branch: 'minimap/b' }
  ])
  let list = both
  const cli = fakeGitCli({ version: VERSION, head: HEAD, listWorktrees: () => list, status: CLEAN })
  const files = folders('/repo', A, B)
  const names = vi.spyOn(files, 'namesIn')
  const owner = { kind: 'ticket', feature: 'board', number: '12' }
  const profile = jsonWorktrees(
    fakeAppData({ read: () => ({ ok: true, value: { '/repo': { [A]: { owner, base: 'main' } } } }) })
  )
  const rootsChanged = vi.fn()
  const worktrees = createWorktrees({
    ...{ cli, files, platform: 'posix' as const, log: { error: vi.fn() }, worktreeProfile: profile, rootsChanged }
  })
  const shown: WorktreeView[][] = []
  const following = worktrees.follow('/repo', { seen: (views) => shown.push(views) })
  onTestFinished(() => following.dispose())
  await vi.waitFor(() => expect(worktrees.hasViews('/repo')).toBe(true))
  const paths = () => worktrees.viewsOf('/repo').map(({ path }) => path)
  /** Git nennt ab jetzt nur noch `b`; der Beobachter sieht gleich nach. */
  function lose(hidden: boolean) {
    files.hidden.push(...(hidden ? ['a'] : []))
    list = listing([{ path: B, branch: 'minimap/b' }])
    worktrees.sessionsChanged('/repo')
  }
  function back() {
    files.hidden.length = 0
    list = both
    worktrees.sessionsChanged('/repo')
  }
  return { worktrees, files, names, rootsChanged, paths, lose, back, shown, owner }
}

it('zeigt weiter, was Git nennt; Ordner und Gedächtnis des verschwiegenen bleiben', async () => {
  const { worktrees, rootsChanged, paths, lose, back, shown, owner } = await setup()
  rootsChanged.mockClear()
  lose(true)
  await vi.waitFor(() => expect(paths()).toEqual([B]))
  expect(shown.at(-1)?.map(({ path }) => path)).toEqual([B])
  expect(worktrees.viewsIncomplete('/repo')).toBe(true)
  expect(await worktrees.hidesWorktrees('/repo')).toBe(true)
  // Auch nach einem weiteren Blick: Seine Sessions gehören noch zur Umgebung.
  worktrees.sessionsChanged('/repo')
  await new Promise((done) => setTimeout(done, 50))
  expect([...worktrees.rootsOf('/repo')].sort()).toEqual([A, B])
  back()
  await vi.waitFor(() => expect(paths()).toEqual([A, B]))
  expect(worktrees.viewsIncomplete('/repo')).toBe(false)
  expect(await worktrees.hidesWorktrees('/repo')).toBe(false)
  // Den Besitzer kennt nur das Gedächtnis; der Branch sagt ihn nicht.
  expect(worktrees.viewsOf('/repo')[0]?.owner).toEqual(owner)
})

it('aus einer vollständigen Liste ist er fort und vergessen, auch nach einer mit Lücke', async () => {
  const { worktrees, files, paths, lose, back } = await setup()
  lose(true)
  await vi.waitFor(() => expect(worktrees.viewsIncomplete('/repo')).toBe(true))
  files.hidden.length = 0
  worktrees.sessionsChanged('/repo')
  await vi.waitFor(() => expect(worktrees.viewsIncomplete('/repo')).toBe(false))
  expect(worktrees.rootsOf('/repo')).toEqual([B])
  back()
  await vi.waitFor(() => expect(paths()).toEqual([A, B]))
  expect(worktrees.viewsOf('/repo')[0]?.owner).toEqual({ kind: 'none' })
})

it('ohne Repository gibt es keine Worktrees, also auch keinen verschwiegenen', async () => {
  const sources = { cli: fakeGitCli(), files: folders('/repo'), platform: 'posix' as const }
  expect(await hidesWorktrees('/repo', sources)).toBe(false)
})

it('fehlt keiner, liest ein Blick keine Dateien dafür', async () => {
  const { worktrees, names, lose } = await setup()
  worktrees.sessionsChanged('/repo')
  await new Promise((done) => setTimeout(done, 50))
  expect(names).not.toHaveBeenCalled()
  lose(false)
  await vi.waitFor(() => expect(worktrees.rootsOf('/repo')).toEqual([B]))
  expect(names).toHaveBeenCalledOnce()
})
