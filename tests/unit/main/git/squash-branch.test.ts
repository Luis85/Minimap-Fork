import { describe, expect, it } from 'vitest'
import { deletePlanned } from '@src/main/git/squash-branch'
import type { GitRun } from '@src/main/ports/git-cli'
import { fakeGitCli, gitOutput } from '../../../fakes/git-cli'
import { fakeWorktreeFiles } from '../../../fakes/worktree-files'

/** Den Branch nach einem Squash-Merge nur auf dem geprüften Commit löschen (worktree-management/17, Q37). */
const TIP = 'd7d5b1d2bdd3804e9bdae2c103695137a670671a'
const BASE = 'b'.repeat(40)
const BRANCH = 'minimap/board/12-a'

/** `git worktree list --porcelain`: der Hauptordner auf `main`, dazu Worktrees mit ihrem Branch. */
function listing(linked: { path: string; branch: string }[] = []): GitRun {
  const block = ({ path, branch }: { path: string; branch: string }) =>
    `worktree ${path}\nHEAD ${BASE}\nbranch refs/heads/${branch}\n`
  return gitOutput([block({ path: '/repo', branch: 'main' }), ...linked.map(block)].join('\n') + '\n')
}

const sourcesOf = (cli: ReturnType<typeof fakeGitCli>) => ({
  cli,
  files: fakeWorktreeFiles(['/repo']),
  platform: 'posix' as const
})
const squash = { branch: BRANCH, squash: { branch: 'main', head: BASE }, tip: TIP }
const merged = { committedPaths: gitOutput('a.txt\0'), sameContent: gitOutput('') }
const deletions = (cli: ReturnType<typeof fakeGitCli>) =>
  cli.calls.filter(({ command }) => ['deleteBranch', 'forceDeleteBranch', 'deleteBranchAt'].includes(command))

describe('deletePlanned: welcher Weg den Branch löscht', () => {
  it('nach Squash nur auf dem geprüften Commit, mit update-ref', async () => {
    const cli = fakeGitCli({ ...merged, listWorktrees: listing(), deleteBranchAt: gitOutput('') })
    expect(await deletePlanned('/repo', squash, sourcesOf(cli))).toMatchObject({ exitCode: 0 })
    expect(cli.calls.map(({ command, args }) => [command, args])).toEqual([
      ['committedPaths', ['/repo', BASE, TIP, '.']],
      ['sameContent', ['/repo', BASE, TIP, ['a.txt']]],
      ['listWorktrees', ['/repo']],
      ['deleteBranchAt', ['/repo', BRANCH, TIP]]
    ])
  })

  it('kam inzwischen ein Commit dazu, verweigert Git, und der Branch bleibt', async () => {
    const moved = `error: cannot lock ref 'refs/heads/${BRANCH}': is at abc but expected ${TIP}\n`
    const cli = fakeGitCli({
      ...merged,
      listWorktrees: listing(),
      deleteBranchAt: { stdout: '', stderr: moved, exitCode: 1 }
    })
    expect(await deletePlanned('/repo', squash, sourcesOf(cli))).toMatchObject({ exitCode: 1 })
  })

  it('steht der Branch irgendwo ausgecheckt, löscht es ihn nicht', async () => {
    const cli = fakeGitCli({ ...merged, listWorktrees: listing([{ path: '/repo.worktrees/anders', branch: BRANCH }]) })
    expect(await deletePlanned('/repo', squash, sourcesOf(cli))).toBeUndefined()
    expect(deletions(cli)).toEqual([])
  })

  it('bleibt die Basis auf demselben Namen, aber einem anderen Commit, bleibt der Branch', async () => {
    const plan = { ...squash, squash: { branch: 'main', head: 'a'.repeat(40) } }
    const cli = fakeGitCli({ ...merged, listWorktrees: listing(), deleteBranchAt: gitOutput('') })
    expect(await deletePlanned('/repo', plan, sourcesOf(cli))).toBeUndefined()
    expect(deletions(cli)).toEqual([])
  })

  it('ohne geprüften Commit versucht es nichts', async () => {
    const cli = fakeGitCli({ ...merged, listWorktrees: listing() })
    expect(await deletePlanned('/repo', { ...squash, tip: null }, sourcesOf(cli))).toBeUndefined()
    expect(deletions(cli)).toEqual([])
  })

  it('ohne Squash mit branch -d', async () => {
    const cli = fakeGitCli({ listWorktrees: listing(), deleteBranch: gitOutput('') })
    await deletePlanned('/repo', { ...squash, squash: false }, sourcesOf(cli))
    expect(deletions(cli).map(({ command }) => command)).toEqual(['deleteBranch'])
  })
})
