import { mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { gitCliOn } from '@src/main/adapters/git-cli/git-cli'
import { gitEnvironment, spawnGit } from '@src/main/adapters/platform/git-launch'
import { cleanUpPreview } from '@src/main/git/worktree-cleanup'
import { createWorktreeMemory } from '@src/main/git/worktree-memory'
import { createWorktreeRemoval } from '@src/main/git/worktree-removal'
import { fakeAppData } from '@tests/fakes/claude-data'
import { fakeWorktreeFiles } from '@tests/fakes/worktree-files'

/** Eine eigene Git-Konfiguration, auch bei Aufruf aus einem Git-Hook. */
async function setup() {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'minimap-worktree-')))
  onTestFinished(() => rm(root, { recursive: true, force: true, maxRetries: 3 }))
  const repo = root.replaceAll('\\', '/') + '/repo'
  const path = repo + '-wt'
  await mkdir(repo)
  const env = gitEnvironment({
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(root, 'gitconfig'),
    HOME: root,
    XDG_CONFIG_HOME: root
  })
  const cli = gitCliOn({ runGit: (args, options) => spawnGit('git', args, { ...options, env }) })
  async function git(...args: string[]) {
    const run = await spawnGit('git', args, { cwd: repo, timeoutMs: 10000, env })
    expect(run).toMatchObject({ exitCode: 0 })
  }
  await git('init', '-b', 'main')
  await git('config', 'status.showUntrackedFiles', 'no')
  await writeFile(join(repo, 'alt.txt'), 'alt')
  await writeFile(join(repo, '.gitignore'), '.env\n')
  await git('add', '.')
  await git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-m', 'Anfang')
  await git('worktree', 'add', '-b', 'test', path)
  const log = { error: vi.fn() }
  const platform = repo.startsWith('/') ? 'posix' : 'win32'
  const memory = createWorktreeMemory(fakeAppData(), log, platform)
  const sources = {
    cli,
    files: fakeWorktreeFiles('all'),
    platform,
    log,
    reserveCleanup: () => ({ dispose: vi.fn() })
  } as const
  const activity = {
    sessions: { environmentSessions: async () => [] },
    terminals: { isStartingIn: () => false, isResuming: () => false, shellFolders: () => [] },
    end: vi.fn(async () => 'ended' as const)
  }
  const removal = createWorktreeRemoval(sources, memory, vi.fn())
  const file = join(path, 'neu', 'Entwurf 1.txt')
  async function draft() {
    await mkdir(join(path, 'neu'))
    await writeFile(file, 'bleibt')
  }
  return { repo, path, cli, file, draft, memory, removal, activity, sources }
}

describe('Echtes Git mit status.showUntrackedFiles=no (worktree-management/26)', () => {
  it.each(['cleanUp', 'removeWorktree'] as const)(
    '%s lässt die nicht verfolgte Datei stehen',
    async (action) => {
      const { repo, path, cli, file, draft, memory, removal, activity, sources } = await setup()
      if (action === 'cleanUp') memory.rememberCommits(repo, path, 'test')
      await draft()
      await writeFile(join(path, '.env'), 'ignoriert')
      expect(await cli.status(path)).toMatchObject({ exitCode: 0, stdout: expect.not.stringContaining('? ') })
      const preview = await cleanUpPreview(repo, path, sources)
      expect(await removal[action](repo, path, activity)).toEqual({ ok: false, reason: 'changed' })
      expect(await readFile(file, 'utf8')).toBe('bleibt')
      expect(preview).toMatchObject({ ignored: ['.env'], untracked: ['neu/Entwurf 1.txt'] })
    },
    30000
  )

  it('Git selbst verweigert auch eine erst nach der Prüfung angelegte Datei', async () => {
    const { repo, path, cli, file, draft } = await setup()
    await draft()
    const run = await cli.removeWorktree(repo, path)
    expect('exitCode' in run && run.exitCode !== 0).toBe(true)
    expect(await readFile(file, 'utf8')).toBe('bleibt')
  }, 30000)

  it('eine beim Entsperren hinzugekommene Datei bleibt stehen, die Sperre kommt zurück', async () => {
    const { repo, path, cli, file, draft, memory, removal, activity } = await setup()
    memory.remember(repo, path, { owner: { kind: 'none' }, base: 'main' })
    expect(await cli.lockWorktree(repo, path)).toMatchObject({ exitCode: 0 })
    vi.spyOn(cli, 'removeWorktree').mockResolvedValueOnce({ reason: 'timeout' })
    expect(await removal.removeWorktree(repo, path, activity)).toEqual({ ok: false, reason: 'timeout' })
    await unlink(join(path, 'alt.txt'))
    const unlock = cli.unlockWorktree
    vi.spyOn(cli, 'unlockWorktree').mockImplementationOnce(async (...args) => {
      const result = await unlock(...args)
      await draft()
      return result
    })
    expect(await removal.removeWorktree(repo, path, activity)).toEqual({ ok: false, reason: 'changed' })
    expect(await readFile(file, 'utf8')).toBe('bleibt')
    expect(await cli.listWorktrees(repo)).toMatchObject({ stdout: expect.stringContaining('locked') })
  }, 30000)

  it('nach Zeitlimit verhindern neue Dateien neben gelöschten jedes Erzwingen', async () => {
    const { repo, path, cli, file, draft, removal, activity } = await setup()
    vi.spyOn(cli, 'removeWorktree').mockResolvedValueOnce({ reason: 'timeout' })
    const force = vi.spyOn(cli, 'forceRemoveWorktree')
    expect(await removal.removeWorktree(repo, path, activity)).toEqual({ ok: false, reason: 'timeout' })
    await unlink(join(path, 'alt.txt'))
    await draft()
    expect(await removal.removeWorktree(repo, path, activity)).toEqual({ ok: false, reason: 'changed' })
    expect(force).not.toHaveBeenCalled()
    expect(await readFile(file, 'utf8')).toBe('bleibt')
  }, 30000)
})
