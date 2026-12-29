/**
 * Diffs eines Submoduls mit echtem `git` (agenten-zugriff/73): Gleich was der Nutzer unter `diff.submodule` einstellt,
 * steht darin nur sein Commit, nie eine Datei daraus.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { changesBetween } from '@src/main/adapters/git-cli/pr-local'
import { withoutCredentials } from '@src/shared/git/diff-parts'
import { realGitRepo } from './real-git'

async function submodule(setting: string) {
  const { repo, cli, git } = await realGitRepo()
  const inSub = (...args: string[]) => git('-C', 'sub', ...args)
  await mkdir(join(repo, 'sub'))
  await inSub('init', '-qb', 'main')
  for (const at of ['.', 'sub']) {
    await git('-C', at, 'config', 'user.name', 'Ada')
    await git('-C', at, 'config', 'user.email', 'ada@example.invalid')
  }
  const commit = async (token: string) => {
    await writeFile(join(repo, 'sub/.env'), `TOKEN=${token}\n`)
    await inSub('add', '.')
    await inSub('commit', '-qm', token)
  }
  await commit('ALT')
  await git('add', 'sub')
  await git('commit', '-qm', 'eins')
  const base = (await git('rev-parse', 'HEAD')).trim()
  await commit('GEHEIM')
  await git('config', 'diff.submodule', setting)
  return { repo, cli, git, base }
}

it.each(['diff', 'log'])('nennt mit diff.submodule=%s in jedem Diff nur den Commit', async (setting) => {
  const { repo, cli, git, base } = await submodule(setting)
  const open = await Promise.all([
    cli.workingPatch(repo, false, ['sub']),
    cli.openPatch(repo, ['sub']),
    cli.fileDiff(repo, 'HEAD', ['sub'])
  ])
  await git('add', 'sub')
  const staged = await cli.stagedDiff(repo)
  await git('commit', '-qm', 'zwei')
  const head = (await git('rev-parse', 'HEAD')).trim()
  await git('branch', 'alt', base)
  const committed = await Promise.all([
    cli.commitPatch(repo, head, ['sub']),
    cli.branchPatch(repo, 'alt', 'main', ['sub']),
    cli.fileDiff(repo, { base: 'alt', branch: 'main' }, ['sub'])
  ])
  const pull = await changesBetween(async (_env, args) => git(...args), repo, head, base)
  const texts = [...open, staged, ...committed].map((run) => ('stdout' in run ? run.stdout : run.reason))
  for (const text of [...texts, pull?.diff]) {
    expect(text).toContain('diff --git a/sub b/sub')
    expect(text).toContain('+Subproject commit ')
    expect(text).not.toContain('GEHEIM')
  }
  // Der Commit-Vorschlag bekommt mehr als einen leeren Text.
  expect(withoutCredentials('stdout' in staged ? staged.stdout : '', () => false)).toContain('+Subproject commit ')
})
