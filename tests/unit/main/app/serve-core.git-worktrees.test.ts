/**
 * Worktrees und Prüfung lesen, gegen den Kern ohne Fenster mit zwei Ordnern (git/12): Jede Operation antwortet mit dem
 * Repository im Ordner des Tokens, die drei Ströme mit einer Momentaufnahme. `git` ist nachgebaut, die Dateien und der Weg
 * über CLI, Tür und Erweiterung sind echt.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { gitOfWorlds, HASH } from '@tests/fakes/git-world'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Projekt mit Git-Ordner und einem Worktree neben den Tickets; `name` steht überall, wo Git etwas nennt. */
function repository(name: string) {
  const folder = project()
  mkdirSync(join(folder, '.git'))
  writeFileSync(join(folder, '.git', 'HEAD'), `ref: refs/heads/${name}\n`)
  const tree = join(folder, 'wt')
  mkdirSync(tree)
  writeFileSync(join(tree, `${name}.txt`), `${name} neu\n`)
  return { folder, tree, name, path: `${name}.txt` }
}

it('jede Antwort gehört zum Ordner des Tokens, ohne ein Fenster', async () => {
  const repositories = [repository('eins'), repository('zwei')] as const
  const gitCli = gitOfWorlds((repo) => {
    const found = repositories.find(({ folder, tree }) => folder === repo || tree === repo)
    return found && { path: found.path, text: found.name, untracked: true, worktree: found.tree }
  })
  const { ask, follow } = await serveFolders(
    repositories.map(({ folder }) => folder),
    { level: 'see', over: { gitCli, gitFiles: nodeGitFiles } }
  )
  for (const { folder, tree, name, path } of repositories) {
    const asked = new Set<string>()
    const said = async (verb: string, input: object = {}) => {
      asked.add(`git.${verb}`)
      const answer = await ask(folder, ['git', verb, JSON.stringify(input)])
      expect(answer, verb).toMatchObject({ ok: true })
      return answer.result
    }
    const first = async (verb: string) => {
      asked.add(`git.${verb}`)
      const stream = follow(folder, ['git', verb])
      const { result } = await stream.next(1)
      await stream.stop()
      return result
    }
    expect(await first('watch-branch')).toMatchObject({ snapshot: { branch: name } })
    expect(await first('watch-checkout')).toMatchObject({ snapshot: { checkout: { changes: 1 } } })
    expect(await first('watch-worktrees')).toMatchObject({
      snapshot: { support: 'git', worktrees: [{ path: tree, branch: 'neben' }] }
    })
    expect(await said('worktree-details', { path: tree })).toMatchObject({
      commits: [{ subject: name }],
      uncommitted: [{ path }]
    })
    expect(await said('worktree-commit', { worktree: tree, hash: HASH })).toMatchObject({ files: [{ path }] })
    const comparison = { kind: 'uncommitted' }
    expect(await said('worktree-diff', { worktree: tree, comparison, path })).toMatchObject({
      patch: expect.stringContaining(`+${name} neu`)
    })
    expect(await said('review-diff', { path: tree, file: path, source: 'open' })).toHaveProperty('stamp')
    expect(await said('worktree-text', { path: tree, file: path, source: 'open' })).toEqual({ text: `${name} neu\n` })
    expect(await said('file-review', { ticket: '.scratch/a/issues/01.md', worktree: tree })).toEqual({ accepted: [] })
    expect(await said('markdown-head', { path: 'docs/a.md' })).toMatchObject({ text: name })
    expect(await said('setup-approval')).toEqual({ commands: null })
    expect(await said('clean-up-preview', { path: tree })).toMatchObject({ path: tree, untracked: [path] })
    expect(await said('remove-entries-preview')).toEqual({ entries: [] })
    // Ein Feld gibt es nur in einem Fenster (git/13).
    const shown = { path: tree, file: path, slot: 'p1' }
    expect(await ask(folder, ['git', 'show-worktree-file', JSON.stringify(shown)])).toMatchObject({
      ok: false,
      reason: 'no-window'
    })
    expect([...asked].toSorted()).toEqual(gitWorktreeOperations.map(({ id }) => id).toSorted())
  }
  // Der Worktree des anderen Ordners ist hier fremd.
  const [mine, foreign] = repositories
  const target = { worktree: foreign.tree, comparison: { kind: 'uncommitted' }, path: foreign.path }
  expect(await ask(mine.folder, ['git', 'worktree-diff', JSON.stringify(target)])).toMatchObject({
    ok: false,
    reason: 'unknown-worktree'
  })
  expect(started.order).not.toContain('fenster.start')
}, 30_000)
