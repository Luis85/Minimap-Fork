/**
 * Git lesen, gegen den Kern ohne Fenster mit zwei Ordnern (git/08): Jede Operation antwortet mit dem Repository im Ordner
 * des Tokens. `git` ist nachgebaut, die Dateien und der Weg über CLI, Tür und Erweiterung sind echt.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { gitOperations } from '@src/shared/plugins/git/operations'
import { gitOfWorlds, HASH, STASH } from '@tests/fakes/git-world'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Projekt mit einem Git-Ordner und einer neuen Datei; `name` steht überall, wo Git etwas nennt. */
function repository(name: string) {
  const folder = project()
  mkdirSync(join(folder, '.git'))
  writeFileSync(join(folder, '.git', 'config'), `[remote "${name}"]\n`)
  writeFileSync(join(folder, `${name}.txt`), `${name} neu\n`)
  return { folder, name, path: `${name}.txt` }
}

it('jede Antwort gehört zum Ordner des Tokens, ohne ein Fenster', async () => {
  const repositories = [repository('eins'), repository('zwei')]
  const gitCli = gitOfWorlds((repo) => {
    const found = repositories.find(({ folder }) => folder === repo)
    return found && { path: found.path, text: found.name, untracked: true }
  })
  const { ask, follow } = await serveFolders(
    repositories.map(({ folder }) => folder),
    { level: 'see', over: { gitCli, gitFiles: nodeGitFiles } }
  )
  for (const { folder, name, path } of repositories) {
    const asked = new Set<string>()
    const said = async (verb: string, input: object = {}) => {
      asked.add(`git.${verb}`)
      const answer = await ask(folder, ['git', verb, JSON.stringify(input)])
      expect(answer, verb).toMatchObject({ ok: true })
      return answer.result
    }
    expect(await said('working-state')).toMatchObject({ branch: name, changes: [{ path, change: 'untracked' }] })
    expect(await said('history')).toMatchObject({ line: [{ subject: name }] })
    expect(await said('show-commit', { hash: HASH })).toMatchObject({ subject: name, files: [{ path }] })
    expect(await said('diff', { target: { kind: 'untracked', path, from: null } })).toMatchObject({
      patch: expect.stringContaining(`+${name} neu`)
    })
    expect(await said('compare', { base: HASH, tip: HASH })).toMatchObject({ files: [{ path }] })
    expect(await said('inspect', { query: { kind: 'working', path } })).toMatchObject({
      text: `${name} neu\n`,
      entry: path
    })
    expect(await said('stashes')).toMatchObject({ stashes: [{ message: name }] })
    expect(await said('stash-files', STASH)).toMatchObject({ fileCount: 2 })
    expect(await said('sync-info')).toEqual({ fetchedAt: null, remotes: [name] })
    expect(await said('branches')).toMatchObject({ local: [{ name }, { name: 'neben' }] })
    expect(await said('discard-preview', { tracked: [], untracked: [path] })).toEqual({
      proof: expect.stringMatching(/^[a-f0-9]{64}$/)
    })
    expect(await said('sessions-in-folder')).toEqual({ sessions: [] })
    const stream = follow(folder, ['git', 'watch-requirement'])
    expect((await stream.next(1)).result).toMatchObject({ snapshot: { repository: expect.any(String) } })
    await stream.stop()
    expect([...asked, 'git.watch-requirement'].toSorted()).toEqual(gitOperations.map(({ id }) => id).toSorted())
  }
  // Die Datei des anderen Ordners gibt es hier nicht.
  const foreign = join(repositories[1]!.folder, repositories[1]!.path)
  const target = { kind: 'untracked', path: foreign, from: null }
  expect(await ask(repositories[0]!.folder, ['git', 'diff', JSON.stringify({ target })])).toMatchObject({
    ok: false,
    reason: expect.stringMatching(/^(outside-scope|not-found)$/)
  })
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('unter der Stufe „Sehen“ kommt ein Grund, kein Wert', async () => {
  const { folder } = repository('eins')
  const { ask } = await serveFolders([folder], { level: 'view', over: { gitFiles: nodeGitFiles } })
  for (const { id } of gitOperations.filter(({ id }) => id === 'git.working-state' || id === 'git.stashes'))
    expect(await ask(folder, id.split('.'))).toMatchObject({ ok: false, reason: 'access-pending' })
})
