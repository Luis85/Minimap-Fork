/** Der Beobachter, wenn Git einen Worktree verschweigt (worktree-management/36): zeigen, was da ist, nichts vergessen. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { everyLinkedFolder } from '@src/main/git/worktree-list'
import { createWorktrees } from '@src/main/git/worktree-watch'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { fakeAppData } from '@tests/fakes/app-data'
import { fakeGitCli, gitOutput } from '../../../fakes/git-cli'
import { CLEAN, folders, HEAD, listing, VERSION } from './worktree-watch-fakes'

const A = '/repo.worktrees/a'
const B = '/repo.worktrees/b'
const OWNER = { kind: 'ticket', feature: 'board', number: '12' }

async function setup(known: object = { owner: OWNER, base: 'main' }) {
  const both = listing([
    { path: A, branch: 'anders' },
    { path: B, branch: 'minimap/b' }
  ])
  let list = both
  const cli = fakeGitCli({ version: VERSION, head: HEAD, listWorktrees: () => list, status: CLEAN })
  const files = folders('/repo', A, B)
  const names = vi.spyOn(files, 'namesIn')
  const profile = jsonWorktrees(fakeAppData({ read: () => ({ ok: true, value: { '/repo': { [A]: known } } }) }))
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
  return { worktrees, files, names, rootsChanged, paths, lose, back, shown }
}

it('zeigt weiter, was Git nennt; Ordner und Gedächtnis des verschwiegenen bleiben', async () => {
  const { worktrees, rootsChanged, paths, lose, back, shown } = await setup()
  rootsChanged.mockClear()
  lose(true)
  await vi.waitFor(() => expect(paths()).toEqual([B]))
  expect(shown.at(-1)?.map(({ path }) => path)).toEqual([B])
  expect(worktrees.viewsIncomplete('/repo')).toBe(true)
  expect(await worktrees.everyLinkedFolder('/repo')).toBeUndefined()
  // Auch nach einem weiteren Blick: Seine Sessions gehören noch zur Umgebung.
  worktrees.sessionsChanged('/repo')
  await new Promise((done) => setTimeout(done, 50))
  expect([...worktrees.rootsOf('/repo')].sort()).toEqual([A, B])
  back()
  await vi.waitFor(() => expect(paths()).toEqual([A, B]))
  expect(worktrees.viewsIncomplete('/repo')).toBe(false)
  expect(await worktrees.everyLinkedFolder('/repo')).toEqual([A, B])
  // Den Besitzer kennt nur das Gedächtnis; der Branch sagt ihn nicht.
  expect(worktrees.viewsOf('/repo')[0]?.owner).toEqual(OWNER)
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
  expect(await everyLinkedFolder('/repo', sources)).toEqual([])
  const cli = fakeGitCli({ version: VERSION, head: gitOutput('', 128), listWorktrees: gitOutput('', 128) })
  expect(await everyLinkedFolder('/repo', { ...sources, cli })).toEqual([])
})

it.each([
  ['Zeitlimit', { listWorktrees: { reason: 'timeout' }, version: VERSION, head: HEAD }],
  ['Abbruch', { listWorktrees: { reason: 'failed' }, version: VERSION, head: HEAD }],
  ['unlesbare Ausgabe', { listWorktrees: gitOutput('?'), version: VERSION, head: HEAD }],
  ['Fehler im Repository', { listWorktrees: gitOutput('', 128), version: VERSION, head: HEAD }],
  ['Git antwortet auf nichts', { listWorktrees: { reason: 'timeout' }, head: { reason: 'timeout' }, version: VERSION }]
] as const)('scheitert die Liste selbst, ist offen, welche es gibt: %s', async (_name, answers) => {
  const sources = { cli: fakeGitCli(answers), files: folders('/repo'), platform: 'posix' as const }
  expect(await everyLinkedFolder('/repo', sources)).toBeUndefined()
})

it('entfernt, am selben Ort ohne Minimap neu angelegt, dann verschwiegen: Er gilt nicht als fort', async () => {
  const { worktrees, files, paths, lose, back } = await setup({ removed: true })
  // Git nennt den Pfad wieder; die Marke des früheren Worktrees steht noch im Gedächtnis.
  expect(paths()).toEqual([A, B])
  lose(true)
  await vi.waitFor(() => expect(paths()).toEqual([B]))
  expect(worktrees.viewsIncomplete('/repo')).toBe(true)
  expect([...worktrees.rootsOf('/repo')].sort()).toEqual([A, B])
  back()
  await vi.waitFor(() => expect(paths()).toEqual([A, B]))
  files.hidden.length = 0
  lose(false)
  await vi.waitFor(() => expect(worktrees.rootsOf('/repo')).toEqual([B]))
  expect(worktrees.viewsIncomplete('/repo')).toBe(false)
  // Die Sessions darin gehören weiter zur Umgebung, als „Worktree entfernt“.
  expect(worktrees.removedOf('/repo')).toEqual([A])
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
