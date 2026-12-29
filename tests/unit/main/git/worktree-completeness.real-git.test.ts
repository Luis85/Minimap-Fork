/** Nennt `git worktree list` jeden Worktree (worktree-management/36)? Mit echten Dateien und echtem `git`. */
import { mkdir, rename, rm, symlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { expect, it, vi } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { pathPlatform } from '@src/main/adapters/platform'
import { everyWorktreeListed, type AdminFacts } from '@src/shared/git/worktree-completeness'
import { parseWorktreeList } from '@src/shared/git/worktree-output'
import { hiddenWorktreeRepo } from './hidden-worktree.testutil'

vi.setConfig({ testTimeout: 60_000 })

async function setup() {
  const world = await hiddenWorktreeRepo()
  const rows = async (from = world.repo) =>
    parseWorktreeList(await world.git('-C', from, 'worktree', 'list', '--porcelain'))!
  const complete = async (from?: string, files: AdminFacts = nodeGitFiles) =>
    everyWorktreeListed(await rows(from), files, path, pathPlatform)
  const admin = path.join(world.repo, '.git', 'worktrees')
  return { ...world, rows, complete, admin }
}

it('nennt Git jeden, ist die Liste vollständig, auch von einem Worktree aus und ohne einen', async () => {
  const { path: tree, git, complete } = await setup()
  expect(await complete()).toBe(true)
  expect(await complete(tree)).toBe(true)
  await git('worktree', 'remove', tree)
  expect(await complete()).toBe(true)
})

it('lässt sich `gitdir` nicht lesen, meldet Git Erfolg, und die Liste ist unvollständig', async () => {
  const { repo, git, complete, hide, show, rows } = await setup()
  await git('worktree', 'add', '-b', 'offen', repo + '-offen')
  await hide()
  expect((await rows()).map(({ path }) => path)).toEqual([repo, repo + '-offen'])
  expect(await complete()).toBe(false)
  expect(await complete(repo + '-offen')).toBe(false)
  await show()
  expect(await complete()).toBe(true)
})

it.each(['kaputt', 'fehlt', 'Ordner'] as const)(
  'ist `HEAD` nicht lesbar (%s), nennt Git den Worktree ohne Branch, und die Liste ist unvollständig',
  async (how) => {
    const { hideHead, rows, complete, path: tree } = await setup()
    const back = await hideHead(how)
    expect((await rows())[1]).toMatchObject({ path: tree, branch: null, head: '0'.repeat(40) })
    expect(await complete()).toBe(false)
    await back()
    expect(await complete()).toBe(true)
  }
)

it('ein Branch ohne Commit und ein losgelöster Commit sind keine Lücke', async () => {
  const { git, path: tree, rows, complete } = await setup()
  await git('-C', tree, 'checkout', '--orphan', 'frisch')
  expect((await rows())[1]).toMatchObject({ branch: 'frisch', head: '0'.repeat(40) })
  expect(await complete()).toBe(true)
  await git('-C', tree, 'checkout', '--detach', '--force', 'main')
  expect((await rows())[1]).toMatchObject({ branch: null })
  expect(await complete()).toBe(true)
})

it('ein Ordner, der sicher kein `gitdir` hat, ist kein Worktree mehr; ein leeres `gitdir` ist nicht sicher', async () => {
  const { admin, complete } = await setup()
  await mkdir(path.join(admin, 'leer'))
  await mkdir(path.join(admin, 'verwaist'))
  await writeFile(path.join(admin, 'verwaist', 'HEAD'), 'ref: refs/heads/weg\n')
  await writeFile(path.join(admin, 'datei'), '')
  expect(await complete()).toBe(true)
  await writeFile(path.join(admin, 'leer', 'gitdir'), '')
  expect(await complete()).toBe(false)
})

it('lässt sich ein Ordner nicht lesen, ist die Liste unvollständig', async () => {
  const { admin, complete, git, path: tree } = await setup()
  // Als root gelten Rechte nicht: Der Port sagt hier, was er ohne Recht sagt.
  const closed = (folder: string): AdminFacts => ({
    ...nodeGitFiles,
    namesIn: async (at) => (at.startsWith(folder) ? undefined : nodeGitFiles.namesIn(at)),
    readText: async (at) => (at.startsWith(folder) ? undefined : nodeGitFiles.readText(at)),
    sureKind: async (at) => (at.startsWith(folder) ? 'unknown' : nodeGitFiles.sureKind(at))
  })
  expect(await complete(undefined, closed(path.join(admin, 'repo-wt')))).toBe(false)
  expect(await complete(undefined, closed(admin))).toBe(false)
  expect(await complete(undefined, closed(path.dirname(admin)))).toBe(false)
  // Statt des Ordners eine Datei: Auch das ist nicht sicher leer.
  await git('worktree', 'remove', tree)
  await writeFile(admin, '')
  expect(await complete()).toBe(false)
})

it('kommt nach der Liste ein Worktree dazu, gilt sie als unvollständig; die nächste nennt ihn', async () => {
  const { repo, git, rows, complete } = await setup()
  const before = await rows()
  await git('worktree', 'add', '-b', 'neu', repo + '-neu')
  expect(await everyWorktreeListed(before, nodeGitFiles, path, pathPlatform)).toBe(false)
  expect(await complete()).toBe(true)
  const listed = await rows()
  await git('worktree', 'remove', repo + '-neu')
  expect(await everyWorktreeListed(listed, nodeGitFiles, path, pathPlatform)).toBe(true)
})

it('zeigen zwei Einträge auf denselben Ordner, muss Git beide nennen', async () => {
  const { admin, rows } = await setup()
  const listed = await rows()
  await mkdir(path.join(admin, 'zweiter'))
  await writeFile(
    path.join(admin, 'zweiter', 'gitdir'),
    (await nodeGitFiles.readText(path.join(admin, 'repo-wt/gitdir'))) ?? ''
  )
  expect(await everyWorktreeListed(listed, nodeGitFiles, path, pathPlatform)).toBe(false)
})

it('ein relativer Verweis zählt am aufgelösten Ort, auch hinter einer Verknüpfung', async () => {
  const { repo, admin, path: tree, rows } = await setup()
  const listed = await rows()
  const relative = path.relative(path.join(admin, 'repo-wt'), path.join(tree, '.git')).replaceAll('\\', '/')
  await writeFile(path.join(admin, 'repo-wt', 'gitdir'), relative + '\n')
  expect(await everyWorktreeListed(listed, nodeGitFiles, path, pathPlatform)).toBe(true)
  await symlink(path.dirname(tree), repo + '-verweis', 'junction')
  await writeFile(path.join(admin, 'repo-wt', 'gitdir'), `../../../../${path.basename(repo)}-verweis/repo-wt/.git\n`)
  expect(await everyWorktreeListed(listed, nodeGitFiles, path, pathPlatform)).toBe(true)
})

it.each(['nackt', 'getrennt'])('findet den gemeinsamen Git-Ordner eines Repositorys: %s', async (kind) => {
  const { repo, git, complete } = await setup()
  const store = repo + '-speicher'
  if (kind === 'nackt') await git('clone', '--bare', repo, store)
  else await git('clone', '--separate-git-dir', store, repo, repo + '-getrennt')
  await git('-C', store, 'worktree', 'add', '-b', 'dort', repo + '-dort')
  expect(await complete(store)).toBe(true)
  expect(await complete(repo + '-dort')).toBe(true)
  const gitdir = path.join(store, 'worktrees', 'repo-dort', 'gitdir')
  await rename(gitdir, gitdir + '-alt')
  await mkdir(gitdir)
  expect(await complete(store)).toBe(false)
  await rm(path.join(store, 'HEAD'))
  expect(await everyWorktreeListed([{ path: store }], nodeGitFiles, path, pathPlatform)).toBe(false)
})
