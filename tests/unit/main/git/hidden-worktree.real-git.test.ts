/**
 * Ein Worktree, den Git verschweigt, gilt nicht als fort (worktree-management/36): Jede Stelle, die aus dem Fehlen in der
 * Liste etwas löscht oder merkt, lässt es bleiben; ist der Eintrag wieder lesbar, geht alles weiter.
 */
import { execFile } from 'node:child_process'
import { rm, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { describe, expect, it, vi } from 'vitest'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { createHalfCreated, discardIncomplete } from '@src/main/git/incomplete-worktree'
import { createWorktree } from '@src/main/git/new-worktree'
import { deletePlanned } from '@src/main/git/squash-branch'
import { ticketWorktree } from '@src/main/git/ticket-worktree'
import { removeEntries, removeEntriesPreview } from '@src/main/git/worktree-cleanup'
import { createWorktrees } from '@src/main/git/worktree-watch'
import { createWorktreeRemoval } from '@src/main/git/worktree-removal'
import type { AbsolutePath } from '@src/shared/brands'
import { fakeAppData } from '@tests/fakes/app-data'
import { hiddenWorktreeRepo } from './hidden-worktree.testutil'

vi.setConfig({ testTimeout: 60_000 })

const activity = {
  sessions: { environmentSessions: async () => [] },
  terminals: {
    isStartingIn: () => false,
    isResuming: () => false,
    directTerminalsIn: () => [],
    shellFolders: () => []
  },
  end: async () => 'ended' as const
}

describe('Branch löschen', () => {
  it('mit `branch -d` nur aus einer vollständigen Liste', async () => {
    const { repo, sources, hide, show, branches } = await hiddenWorktreeRepo()
    const plan = { branch: 'test', squash: false as const, tip: null }
    await hide()
    expect(await deletePlanned(repo, plan, sources)).toBeUndefined()
    expect(await branches()).toContain('test')
    await show()
    // Jetzt sieht Git selbst, dass er ausgecheckt ist.
    expect(await deletePlanned(repo, plan, sources)).toMatchObject({ exitCode: 1 })
    expect(await branches()).toContain('test')
  })

  it('nach einem Squash-Merge ebenso', async () => {
    const { repo, path, git, sources, hide, branches } = await hiddenWorktreeRepo()
    for (const folder of [path, repo]) {
      await writeFile(join(folder, 'neu.txt'), 'neu')
      await git('-C', folder, 'add', '.')
      await git('-C', folder, 'commit', '-m', 'Inhalt in ' + folder)
    }
    const [head, tip] = [(await git('rev-parse', 'main')).trim(), (await git('rev-parse', 'test')).trim()]
    const plan = { branch: 'test', squash: { branch: 'main', head }, tip }
    await git('worktree', 'add', '-b', 'anderer', repo + '-anderer')
    await hide('repo-anderer')
    await git('worktree', 'remove', path)
    expect(await deletePlanned(repo, plan, sources)).toBeUndefined()
    expect(await branches()).toContain('test')
    await rm(join(repo, '.git/worktrees/repo-anderer'), { recursive: true })
    expect(await deletePlanned(repo, plan, sources)).toMatchObject({ exitCode: 0 })
    expect(await branches()).not.toContain('test')
  })
})

describe('Die Pflege, die Git selbst anstößt', () => {
  it('nimmt nach einem Abruf den Eintrag nicht mit, dessen `gitdir` gerade nicht lesbar ist', async () => {
    const { repo, git, hide, show, branches, cli, path } = await hiddenWorktreeRepo()
    await git('clone', '--bare', repo, repo + '-origin.git')
    await git('remote', 'add', 'origin', repo + '-origin.git')
    // Neues Git stößt sie dann nach jedem Abruf an, sofort statt im Hintergrund.
    await git('config', 'maintenance.autoDetach', 'false')
    await git('config', 'maintenance.strategy', 'geometric')
    await hide()
    await git('fetch', 'origin')
    await show()
    expect(await cli.listWorktrees(repo)).toMatchObject({ stdout: expect.stringContaining(path) })
    expect(await branches()).toContain('test')
  })

  it('gilt nur für diesen Aufruf: Die Konfiguration bleibt, und ein Git ohne diese Pflege übergeht die Angabe', async () => {
    const { repo, git, env } = await hiddenWorktreeRepo()
    const key = 'maintenance.worktree-prune.auto'
    // Der Aufruf sieht sie als Angabe von außen; in keiner Datei steht sie.
    expect(await git('config', '--show-origin', '--get', key)).toMatch(/^command line:\s+0\s*$/)
    expect(await git('config', '--local', '--list')).not.toContain('maintenance')
    // Älteres Git kennt sie so wenig wie jedes Git diese: kein Fehler und keine Warnung.
    const unknown = Object.fromEntries(
      Object.entries(env).map(([name, value]) => [name, value === key ? key + 'x' : value])
    )
    const run = promisify(execFile)('git', ['status', '--porcelain'], { cwd: repo, env: unknown })
    expect(await run).toEqual({ stdout: '', stderr: '' })
  })
})

describe('Einträge entfernen', () => {
  async function orphaned() {
    const world = await hiddenWorktreeRepo()
    const gone = world.repo + '-weg'
    await world.git('worktree', 'add', '-b', 'weg', gone)
    await rm(gone, { recursive: true })
    return { ...world, gone, prune: vi.spyOn(world.cli, 'pruneWorktrees') }
  }

  it('kein `prune`, solange Git einen Eintrag verschweigt: Es nähme ihn mit', async () => {
    const { repo, gone, path, sources, memory, hide, show, prune, cli } = await orphaned()
    await hide()
    expect(await removeEntriesPreview(repo, sources, memory)).toEqual({ ok: false, reason: 'git' })
    expect(await removeEntries(repo, [gone], sources, memory)).toEqual({ ok: false, reason: 'git' })
    expect(prune).not.toHaveBeenCalled()
    expect(memory.removedOf(repo)).toEqual([])
    await show()
    expect(await removeEntries(repo, [gone], sources, memory)).toEqual({ ok: true })
    expect(memory.removedOf(repo)).toEqual([gone])
    expect(await cli.listWorktrees(repo)).toMatchObject({ stdout: expect.stringContaining(path) })
  })

  it('verschweigt Git danach einen, ist offen, was entfernt ist: `unconfirmed`', async () => {
    const { repo, gone, sources, memory, hide, prune, cli } = await orphaned()
    const run = cli.pruneWorktrees.bind(cli)
    prune.mockRestore()
    vi.spyOn(cli, 'pruneWorktrees').mockImplementation(async (at) => {
      const result = await run(at)
      await hide()
      return result
    })
    expect(await removeEntries(repo, [gone], sources, memory)).toEqual({ ok: false, reason: 'unconfirmed' })
    expect(memory.removedOf(repo)).toEqual([])
  })
})

describe('Erneut versuchen nach einem Zeitlimit', () => {
  async function timedOut() {
    const world = await hiddenWorktreeRepo()
    const { repo, path, cli, sources, memory } = world
    const removal = createWorktreeRemoval({ ...sources, reserveCleanup: () => ({ dispose: vi.fn() }) }, memory, vi.fn())
    vi.spyOn(cli, 'removeWorktree').mockResolvedValueOnce({ reason: 'timeout' })
    const retry = () => removal.removeWorktree(repo, path, activity)
    expect(await retry()).toEqual({ ok: false, reason: 'timeout' })
    return { ...world, retry, prune: vi.spyOn(cli, 'pruneWorktrees') }
  }

  it('verschweigt Git den Worktree, gilt er nicht als entfernt', async () => {
    const { repo, path, memory, hide, show, retry } = await timedOut()
    await hide()
    expect(await retry()).toEqual({ ok: false, reason: 'git' })
    expect(memory.removedOf(repo)).toEqual([])
    await show()
    expect(await retry()).toEqual({ ok: true })
    expect(memory.removedOf(repo)).toEqual([path])
  })

  it('fehlt schon `.git`, kein `prune` neben einem verschwiegenen Eintrag', async () => {
    const { repo, path, git, hide, show, retry, prune } = await timedOut()
    await git('worktree', 'add', '-b', 'anderer', repo + '-anderer')
    await hide('repo-anderer')
    await unlink(join(path, '.git'))
    expect(await retry()).toEqual({ ok: false, reason: 'git' })
    expect(prune).not.toHaveBeenCalled()
    await show('repo-anderer')
    expect(await retry()).toEqual({ ok: true })
    expect(prune).toHaveBeenCalledOnce()
  })
})

describe('Anlegen', () => {
  const request = { kind: 'new', base: 'main', short: '7f3a' } as const

  it('checkt einen vorhandenen Branch nicht neben einem verschwiegenen Worktree aus; ein neuer Branch geht', async () => {
    const { repo, sources, memory, hide } = await hiddenWorktreeRepo()
    await hide()
    const existing = { ...request, existingBranch: true, pullRequestBranch: 'test' }
    expect(await createWorktree(repo, existing, sources, memory)).toEqual({ reason: 'unavailable' })
    expect(await createWorktree(repo, request, sources, memory)).toMatchObject({ branch: 'minimap/session-7f3a' })
  })

  it.each([true, false])(
    'abgebrochen: Der frische Branch bleibt, wenn Git einen Worktree verschweigt (%s)',
    async (hidden) => {
      const { repo, cli, git, sources, memory, hide, branches } = await hiddenWorktreeRepo()
      if (hidden) await hide()
      const stop = new AbortController()
      vi.spyOn(cli, 'addWorktree').mockImplementation(async (_repo, { branch }) => {
        await git('branch', branch)
        stop.abort()
        return { reason: 'failed' }
      })
      expect(await createWorktree(repo, request, sources, memory, stop.signal)).toEqual({ reason: 'cancelled' })
      expect((await branches()).includes('minimap/session-7f3a')).toBe(hidden)
    }
  )

  it('verwirft den halb angelegten Worktree, aber nicht seinen Branch, wenn Git einen anderen verschweigt', async () => {
    const { repo, path, git, sources, memory, hide, branches } = await hiddenWorktreeRepo()
    await git('worktree', 'add', '-b', 'anderer', repo + '-anderer')
    await hide('repo-anderer')
    memory.remember(repo, path, { owner: { kind: 'none' }, base: 'main' })
    const half = createHalfCreated(sources.platform)
    half.add(repo, path)
    const discarded = await discardIncomplete(repo, path, sources, memory, half, async () => false)
    expect(discarded).toEqual({ ok: false, reason: 'branch-kept' })
    expect(await branches()).toContain('test')
  })
})

describe('Der Worktree eines Tickets', () => {
  const TICKET = '.scratch/board/issues/12-a.md'

  it('verschweigt Git einen, heißt es nicht „keiner“: `worktrees-unreadable`', async () => {
    const { repo, path, git, sources, memory, hide, show } = await hiddenWorktreeRepo('minimap/board/12-a')
    await hide()
    expect(await ticketWorktree(repo, TICKET, sources, memory)).toEqual({ reason: 'worktrees-unreadable' })
    await show()
    expect(await ticketWorktree(repo, TICKET, sources, memory)).toBe(path)
    // Steht der gesuchte in der Liste, zählt ein anderer verschwiegener nicht.
    await git('worktree', 'add', '-b', 'anderer', repo + '-anderer')
    await hide('repo-anderer')
    expect(await ticketWorktree(repo, TICKET, sources, memory)).toBe(path)
  })

  it('von Hand gelöscht, hält ein gemerkter Worktree nach einem Neustart kein Ticket auf', async () => {
    const { repo, path, git, sources } = await hiddenWorktreeRepo('minimap/board/12-a')
    const other = '.scratch/board/issues/14-c.md'
    const known = { [path]: { owner: { kind: 'ticket', feature: 'board', number: '12' }, base: 'main', seen: 1 } }
    const worktreeProfile = jsonWorktrees(fakeAppData({ read: () => ({ ok: true, value: { [repo]: known } }) }))
    /** Minimap startet neu und sieht einmal nach. */
    async function restarted() {
      const worktrees = createWorktrees({ ...sources, worktreeProfile, rootsChanged: () => undefined })
      const following = worktrees.follow(repo)
      await worktrees.looked(repo)
      const seen = {
        views: worktrees.viewsOf(repo).map(({ state }) => state?.kind),
        linked: await worktrees.everyLinkedFolder(repo),
        own: await worktrees.ticketWorktree(repo as AbsolutePath, TICKET),
        other: await worktrees.ticketWorktree(repo as AbsolutePath, other)
      }
      following.dispose()
      return seen
    }
    await rm(path, { recursive: true })
    // Git nennt ihn noch: Nur sein eigenes Ticket wartet.
    expect(await restarted()).toEqual({
      ...{ views: ['missing'], linked: [path] },
      ...{ own: { reason: 'worktree-missing' }, other: undefined }
    })
    await git('worktree', 'prune')
    expect(await restarted()).toEqual({ views: [], linked: [], own: undefined, other: undefined })
  })

  it('legt eben ein anderer Start einen Worktree an, hilft gleich die nächste Liste', async () => {
    const { repo, cli, git, sources, memory } = await hiddenWorktreeRepo('minimap/board/12-a')
    const before = await cli.listWorktrees(repo)
    await git('worktree', 'add', '-b', 'minimap/board/13-b', repo + '-13')
    vi.spyOn(cli, 'listWorktrees').mockResolvedValueOnce(before)
    expect(await ticketWorktree(repo, '.scratch/board/issues/14-c.md', sources, memory)).toBeUndefined()
  })
})
