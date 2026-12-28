/** Lokale Merges und die persönliche Kopie, wenn Git einen Worktree verschweigt (worktree-management/36). */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import { createPersonalGit } from '@src/main/adapters/git-cli/personal'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { spawnGit } from '@src/main/adapters/platform/git-launch'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { newRecord } from '@src/main/pull-requests/records'
import { absolutePath } from '@src/shared/brands'
import { hiddenWorktreeRepo } from '../git/hidden-worktree.testutil'

vi.setConfig({ testTimeout: 60_000 })

const gitWith =
  (env: NodeJS.ProcessEnv): HostPlatform['runGit'] =>
  (args, options) =>
    spawnGit('git', args, { ...options, env })

/** Der Pull Request `test` nach `ziel`; `test` ist im Worktree `repo-wt` ausgecheckt. */
async function setup() {
  const world = await hiddenWorktreeRepo()
  const { repo, path, git, env } = world
  await git('config', 'commit.gpgsign', 'false')
  await git('branch', 'ziel')
  await writeFile(join(path, 'neu.txt'), 'neu')
  await git('-C', path, 'add', '.')
  await git('-C', path, 'commit', '-m', 'Neu')
  const tipOf = async (branch: string) => (await git('rev-parse', branch)).trim()
  const [head, base] = [await tipOf('test'), await tipOf('ziel')]
  const text = { title: 'Neu', description: '', branch: 'test', base: 'ziel', tickets: [], contextId: 'x' }
  const pr = newRecord('lokal', text)
  const port = createPullRequestGit(
    { runGit: gitWith(env) },
    createGitHubClient(async () => undefined)
  )
  const merge = () => port.run(repo, pr, { kind: 'merge', id: 'lokal', head, base, strategy: 'merge' })
  return { ...world, port, pr, merge, tipOf, head, base }
}

it.each([
  ['das Ziel', 'repo-ziel'],
  ['der Branch des Pull Requests', 'repo-wt']
])('mergt nicht, wenn Git einen Worktree verschweigt: %s', async (_, name) => {
  const { repo, git, hide, show, merge, tipOf, base, port, pr, head } = await setup()
  await git('worktree', 'add', repo + '-ziel', 'ziel')
  await hide(name)
  expect(await merge()).toEqual({ reason: 'busy' })
  expect(await tipOf('ziel')).toBe(base)
  // Ansehen geht weiter mit dem, was Git nennt.
  expect(await port.local!(repo, pr)).toMatchObject({ value: { head, base } })
  await show(name)
  expect(await merge()).toMatchObject({ value: { merged: true } })
  expect(await git('-C', repo + '-ziel', 'status', '--porcelain')).toBe('')
})

it('stehen beide Branches in der Liste, hält ein anderer verschwiegener Worktree den Merge nicht auf', async () => {
  const { repo, git, hide, merge } = await setup()
  await git('worktree', 'add', repo + '-ziel', 'ziel')
  await git('worktree', 'add', '-b', 'anderer', repo + '-anderer')
  await hide('repo-anderer')
  expect(await merge()).toMatchObject({ value: { merged: true } })
})

it('legt keine zweite persönliche Kopie an, wenn Git die erste verschweigt', async () => {
  const { repo, hide, show, cli, env } = await hiddenWorktreeRepo()
  const personal = createPersonalGit({ runGit: gitWith(env) }, async () => 'Luisa')
  const made = await personal.checkout(absolutePath(repo), 'Luisa')
  expect(made).toHaveProperty('value')
  await hide('workspace-Luisa')
  expect(await personal.checkout(absolutePath(repo), 'Luisa')).toEqual({ reason: 'unavailable' })
  await show('workspace-Luisa')
  expect(await personal.checkout(absolutePath(repo), 'Luisa')).toEqual(made)
  await hide()
  expect(await personal.checkout(absolutePath(repo), 'Kim')).toEqual({ reason: 'unavailable' })
  expect(await cli.listBranches(repo)).toMatchObject({ stdout: expect.not.stringContaining('Kim') })
})
