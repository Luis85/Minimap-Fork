import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { fakeAppData } from '@tests/fakes/app-data'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchWorktrees } from '@src/main/git/worktree-watch'
import { createWorktreeMemory } from '@src/main/git/worktree-memory'
import { ruleKeeps } from '@src/main/ports/file-watcher'
import type { GitRun } from '@src/main/ports/git-cli'
import { fakeFileWatcher } from '../../../fakes/file-watcher'
import { fakeGitCli } from '../../../fakes/git-cli'
import { CLEAN, commands, folders, HEAD, listing, settle, VERSION } from './worktree-watch-fakes'

const memory = () => createWorktreeMemory(jsonWorktrees(fakeAppData()), { error: vi.fn() }, 'posix')

let close: (() => void) | undefined
afterEach(() => close?.())

/**
 * Startet den Beobachter mit Wächter, Abfrage-Takt eine Minute: Jeder weitere
 * Blick kam vom Wächter. `hold` hält jeden Blick an seinem Anfang auf.
 */
async function started(
  listWorktrees: GitRun,
  paths = ['/repo', '/repo/.git'],
  hold = async () => undefined,
  names: Record<string, string> = {}
) {
  const cli = fakeGitCli({ version: VERSION, head: HEAD, listWorktrees, status: CLEAN })
  const files = folders(...paths, '/repo.worktrees/a')
  for (const [path, name] of Object.entries(names))
    files.starts[`${path}/.git`] = { text: `gitdir: /repo/.git/worktrees/${name}\n`, truncated: false }
  const kind = files.kind
  files.kind = async (path) => {
    if (path === '/repo') await hold()
    return kind(path)
  }
  const watcher = fakeFileWatcher()
  const shown = vi.fn()
  const watch = watchWorktrees(
    '/repo',
    shown,
    () => undefined,
    { cli, files, platform: 'posix', log: { error: vi.fn() }, watcher },
    memory(),
    { checkMs: 60_000, recheckMs: 60_000 }
  )
  close = () => watch.close()
  await vi.waitFor(() => expect(shown).toHaveBeenCalled())
  await settle()
  return { cli, watcher, watch, shown }
}

describe('Der Wächter über das Reflog (worktree-management/21)', () => {
  it('beobachtet HEAD und Reflog von Hauptordner und Worktrees, dazu den Index der Worktrees, nicht Objekte, Refs und Sperren', async () => {
    const { watcher } = await started(listing([]))
    const rule = watcher.at('/repo/.git')!.rule
    const keeps = (path: string) => ruleKeeps(rule, path.split('/'))
    expect(keeps('HEAD')).toBe(true)
    expect(keeps('logs/HEAD')).toBe(true)
    expect(keeps('worktrees/a/HEAD')).toBe(true)
    expect(keeps('worktrees/a/logs/HEAD')).toBe(true)
    expect(keeps('index')).toBe(false)
    expect(keeps('index.lock')).toBe(false)
    expect(keeps('objects/ab/cdef')).toBe(false)
    expect(keeps('refs/heads/main')).toBe(false)
    expect(keeps('worktrees/a/index')).toBe(true)
    expect(keeps('worktrees/a/index.lock')).toBe(false)
    expect(keeps('worktrees/a/HEAD.lock')).toBe(false)
    expect(keeps('logs/refs/heads/main')).toBe(false)
  })

  it('ein Commit oder Merge sieht sofort nach, nicht erst im Abfrage-Takt', async () => {
    const { cli, watcher } = await started(listing([{ path: '/repo.worktrees/a', branch: 'minimap/a' }]))
    const before = commands(cli, 'listWorktrees')
    const reflog = watcher.at('/repo/.git')
    expect(reflog).toBeDefined()
    reflog!.touch('logs/HEAD')
    await vi.waitFor(() => expect(commands(cli, 'listWorktrees')).toBe(before + 1))
    reflog!.rescan()
    await vi.waitFor(() => expect(commands(cli, 'listWorktrees')).toBe(before + 2))
  })

  it('nach dem Status fragt er nur im Worktree, in dem sich etwas bewegte (remote-control/313)', async () => {
    const [one, two] = ['/repo.worktrees/a', '/repo.worktrees/b']
    const { cli, watcher, watch } = await started(
      listing([
        { path: one, branch: 'minimap/a' },
        { path: two, branch: 'minimap/b' }
      ]),
      ['/repo', '/repo/.git', two],
      undefined,
      { [one]: 'erster', [two]: 'zweiter' }
    )
    const reflog = watcher.at('/repo/.git')!
    /** Die Worktrees, in denen `act` ein `git status` auslöst. */
    const asked = async (act: () => void, looks = 1) => {
      const [looked, before] = [commands(cli, 'listWorktrees'), cli.statusCalls.length]
      act()
      await vi.waitFor(() => expect(commands(cli, 'listWorktrees')).toBe(looked + looks))
      await settle(5)
      return cli.statusCalls.slice(before)
    }
    expect(await asked(() => reflog.touch('logs/HEAD'))).toEqual([])
    expect(await asked(() => reflog.touch('worktrees/zweiter/logs/HEAD'))).toEqual([two])
    expect(await asked(() => watch.now([`${one}/src`]))).toEqual([one, two])
    expect(await asked(() => reflog.rescan())).toEqual([one, two])
  })

  it('ein neuer Index zieht keinen Blick vor, der nächste fragt dort nach', async () => {
    const path = '/repo.worktrees/a'
    const { cli, watcher, watch } = await started(listing([{ path, branch: 'minimap/a' }]), undefined, undefined, {
      [path]: 'a'
    })
    const [looks, statuses] = [commands(cli, 'listWorktrees'), cli.statusCalls.length]
    watcher.at('/repo/.git')!.touch('worktrees/a/index')
    await settle(5)
    expect(commands(cli, 'listWorktrees')).toBe(looks)
    watch.now([])
    await vi.waitFor(() => expect(cli.statusCalls).toHaveLength(statuses + 1))
  })

  it('Meldungen während eines Blicks ergeben genau einen weiteren', async () => {
    let release: (() => void) | undefined
    let holding = false
    const { cli, watcher } = await started(
      listing([{ path: '/repo.worktrees/a', branch: 'minimap/a' }]),
      undefined,
      async () => {
        if (holding) await new Promise<void>((resolve) => (release = resolve))
      }
    )
    const before = commands(cli, 'listWorktrees')
    const reflog = watcher.at('/repo/.git')!
    holding = true
    reflog.touch('logs/HEAD')
    await vi.waitFor(() => expect(release).toBeDefined())
    holding = false
    reflog.touch('worktrees/a/logs/HEAD')
    reflog.touch('worktrees/a/HEAD')
    release!()
    await vi.waitFor(() => expect(commands(cli, 'listWorktrees')).toBe(before + 2))
    await settle(20)
    expect(commands(cli, 'listWorktrees')).toBe(before + 2)
  })

  it('endet mit dem Beobachter', async () => {
    const { watcher, watch } = await started(listing([]))
    watch.close()
    expect(watcher.watches.every((each) => each.closed)).toBe(true)
  })

  it('ohne Ordner .git kein Wächter, es bleibt beim Abfrage-Takt', async () => {
    const { watcher } = await started(listing([]), ['/repo'])
    expect(watcher.watches).toEqual([])
  })
})
