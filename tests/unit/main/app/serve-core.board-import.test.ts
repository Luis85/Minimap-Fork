/**
 * Anforderungen importieren gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/84), gefragt mit der CLI: Jeder
 * importiert nur in den Ordner seines Tokens und nur aus ihm oder einem seiner Worktrees, in der Sprache der App.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { nodeMarkdownSource } from '@src/main/adapters/node-files/markdown-source'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { realGitRepo } from '../git/real-git'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const workflowPorts = { importPlanner: memoryImportPlanner(), markdownSource: nodeMarkdownSource }

/** Eine Quelle mit einem Feature und einem Ticket ohne Feature. */
function requirements(folder: string, title: string): string {
  const source = join(folder, 'docs', 'anforderungen')
  mkdirSync(source, { recursive: true })
  writeFileSync(join(source, `${title}.md`), '---\ntype: Feature\n---\n\nText.\n')
  writeFileSync(join(source, 'Lose.md'), '---\ntype: PBI\n---\n\nText.\n')
  return source
}
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'base64')])

it('öffnet, zählt, plant und schreibt ohne Fenster, je Ordner für sich', async () => {
  const [folder, foreign] = [project(), project()]
  const [source, other] = [requirements(folder, 'Suche'), requirements(foreign, 'Ausleihe')]
  const { ask, follow } = await serveFolders([folder, foreign], { over: { workflowPorts } })
  const before = contentsOf(foreign)
  const said = (verb: string, input: object) => ask(folder, ['board', verb, JSON.stringify(input)], foreign)

  const opened = await said('open-import-source', { source })
  expect(opened).toMatchObject({ ok: true, result: { files: 2, skipped: [] } })
  const { mapping } = opened.result as { mapping: { fields: object } }
  expect((await said('survey-import', { source, fields: mapping.fields })).result).toMatchObject({
    survey: { files: 2 }
  })
  expect((await said('preview-import', { source, mapping })).result).toMatchObject({ features: 2, tickets: 1 })
  for (const outside of [other, foreign, join(folder, '..')])
    expect(await said('open-import-source', { source: outside })).toMatchObject({ ok: false, reason: 'outside-scope' })

  const run = follow(folder, ['board', 'run-import', JSON.stringify({ source, mapping })])
  expect(await run.ended).toMatchObject({ exitCode: 0 })
  expect(run.lines[0]!.result).toMatchObject({ snapshot: { total: 3 } })
  const last = run.lines.map(({ result }) => result['change'] as { result?: { created: string[] } } | undefined)
  const created = last.find((change) => change?.result)?.result?.created ?? []
  expect(created).toHaveLength(3)
  for (const entry of created) expect(existsSync(join(folder, entry)), entry).toBe(true)
  expect(created).toContain('.scratch/ohne-feature/spec.md')
  expect(contentsOf(foreign)).toEqual(before)
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('ein Verweis nach draußen hilft nicht, ein Worktree der Umgebung schon', async () => {
  const { repo, cli, git } = await realGitRepo()
  await git('-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '--allow-empty', '-m', 'Start')
  const tree = `${repo}.worktrees/suche`
  await git('worktree', 'add', '-b', 'suche', tree)
  const source = requirements(tree, 'Suche')
  symlinkSync(requirements(project(), 'Fremd'), join(repo, 'verweis'), 'junction')
  // Wie alt das Git dieses Rechners ist, prüft ein anderer Test.
  const gitCli = { ...cli, version: async () => ({ exitCode: 0, stdout: 'git version 2.55.0', stderr: '' }) }
  const over = { workflowPorts, gitCli, gitFiles: nodeGitFiles as never }
  const { ask } = await serveFolders([repo], { over })
  const open = (path: string) => ask(repo, ['board', 'open-import-source', JSON.stringify({ source: path })])
  expect(await open(join(repo, 'verweis'))).toMatchObject({ ok: false, reason: 'outside-scope' })
  expect(await open(source)).toMatchObject({ ok: true, result: { files: 2 } })
}, 30_000)
