/** Ein echtes Repository, in dem Git Einträge von Worktrees verschweigt (worktree-management/36). */
import { mkdir, readFile, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { vi } from 'vitest'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { pathPlatform } from '@src/main/adapters/platform'
import { createWorktreeMemory } from '@src/main/git/worktree-memory'
import { fakeAppData } from '@tests/fakes/app-data'
import { realGitRepo } from './real-git'

/** Ein Repository mit einem Commit auf `main` und einem Worktree `repo-wt` auf dem Branch `test`. */
export async function hiddenWorktreeRepo(branch = 'test') {
  const { repo, cli, git, env } = await realGitRepo()
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  await writeFile(join(repo, 'alt.txt'), 'alt')
  await git('add', '.')
  await git('commit', '-m', 'Anfang')
  const path = repo + '-wt'
  await git('worktree', 'add', '-b', branch, path)
  const log = { error: vi.fn() }
  const memory = createWorktreeMemory(jsonWorktrees(fakeAppData()), log, pathPlatform)
  const sources = { cli, files: nodeGitFiles, platform: pathPlatform, log }
  const gitdir = (name: string) => join(repo, '.git', 'worktrees', name, 'gitdir')
  const aside = (name: string) => join(repo, '.git', name + '-gitdir')
  /** Ein Ordner statt der Datei `gitdir`: So kann auch root sie nicht lesen, und Git überspringt den Eintrag still. */
  async function hide(name = 'repo-wt') {
    await rename(gitdir(name), aside(name))
    await mkdir(gitdir(name))
  }
  async function show(name = 'repo-wt') {
    await rmdir(gitdir(name))
    await rename(aside(name), gitdir(name))
  }
  const head = join(repo, '.git', 'worktrees', 'repo-wt', 'HEAD')
  /** Macht `HEAD` des Worktrees unlesbar: Git nennt ihn dann, aber nicht seinen Branch. Gibt den Weg zurück. */
  async function hideHead(how: 'kaputt' | 'fehlt' | 'Ordner') {
    const before = await readFile(head, 'utf8')
    await rm(head)
    if (how === 'kaputt') await writeFile(head, 'kein Verweis\n')
    if (how === 'Ordner') await mkdir(head)
    return async () => {
      await rm(head, { recursive: true, force: true })
      await writeFile(head, before)
    }
  }
  const branches = async () => (await git('for-each-ref', '--format=%(refname:short)', 'refs/heads')).trim().split('\n')
  return { repo, env, path, cli, git, memory, sources, hide, show, hideHead, branches }
}
