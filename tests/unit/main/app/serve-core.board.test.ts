/**
 * `board.*` gegen den Kern ohne Fenster (workflow-board/67), gefragt mit der CLI über die Tür: lesen, anlegen, Status
 * setzen, verschieben. Der Ordner ist immer der des Tokens; `--folder` und der Arbeitsordner ändern ihn nicht. Mit echtem
 * Git kennt das Board auch ohne Fenster die Worktrees (workflow-board/71).
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { realGitRepo } from '../git/real-git'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Jede Datei eines Ordners mit ihrem Inhalt. */
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'utf8')])

/** `minimap serve` mit einem Client-Token für `folder`, vorab erteilt bis „Steuern“. */
async function served(folder: string) {
  const { ask } = await serveFolders([folder])
  return (cwd: string, ...args: string[]) => ask(folder, args, cwd)
}

const NEW = ['--feature', 'terminal', '--title', 'Neu', '--type', 'task', '--description', 'Etwas.']

it('liest, legt an, setzt den Status, verschiebt und liest das Ergebnis, ohne ein Fenster', async () => {
  const folder = project()
  const ask = await served(folder)
  expect((await ask(folder, 'board', 'show')).result).toMatchObject({ tickets: { length: 4 }, worktreesKnown: true })
  const made = await ask(folder, 'board', 'create-ticket', ...NEW)
  const ticket = '.scratch/terminal/issues/13-neu.md'
  expect(made).toMatchObject({ ok: true, result: { ticket, feature: 'terminal', number: '13' } })
  const move = (revision: unknown, ...to: string[]) =>
    ask(folder, 'board', 'move-ticket', '--ticket', ticket, '--revision', String(revision), ...to)
  expect(await move(made.result['revision'], '--column', 'build')).toMatchObject({ ok: false, reason: 'in-triage' })
  const ready = await move(made.result['revision'], '--status', 'ready-for-agent')
  expect(ready).toMatchObject({ ok: true, result: { status: 'ready-for-agent', column: 'ready' } })
  const built = await move(ready.result['revision'], '--column', 'build')
  expect(built).toMatchObject({ ok: true, result: { column: 'build' } })
  const shown = await ask(folder, 'board', 'show', '--feature', 'terminal')
  const { revision } = built.result
  expect(shown.result['tickets']).toContainEqual(
    expect.objectContaining({ ticket, status: 'ready-for-agent', column: 'build', revision })
  )
  expect(started.order).not.toContain('fenster.start')
})

it('--folder und der Arbeitsordner zeigen auf einen fremden Ordner: Er bleibt, wie er ist', async () => {
  const [folder, foreign] = [project(), project()]
  const ask = await served(folder)
  rmSync(join(foreign, '.scratch/agent-inbox'), { recursive: true })
  const before = contentsOf(foreign)
  const shown = await ask(foreign, 'board', 'show', '--folder', foreign)
  expect(shown.result).toMatchObject({ features: { length: 3 }, tickets: { length: 4 } })
  const made = await ask(foreign, 'board', 'create-ticket', ...NEW, '--folder', foreign)
  expect(made).toMatchObject({ ok: true, result: { number: '13' } })
  const { ticket, revision } = made.result
  const to = ['--ticket', String(ticket), '--revision', String(revision), '--status', 'needs-info']
  expect(await ask(foreign, 'board', 'move-ticket', ...to, '--folder', foreign)).toMatchObject({ ok: true })
  expect(contentsOf(foreign)).toEqual(before)
  expect(readFileSync(join(folder, String(ticket)), 'utf8')).toContain('needs-info')
})

it('ohne Fenster gilt die Fassung im Worktree: Verschieben ändert dessen Datei, Anlegen zählt über alle Worktrees', async () => {
  const { repo, cli, git } = await realGitRepo()
  const issues = join('.scratch', 'terminal', 'issues')
  const ticket = '.scratch/terminal/issues/01-a.md'
  const text = (title: string) =>
    `# 01: ${title}\n\n**Type:** task\n\n**Status:** ready-for-agent\n\nPlan: [Plan](../specs/plan.md)\n\n**Anforderungen:** A1\n`
  mkdirSync(join(repo, issues), { recursive: true })
  writeFileSync(join(repo, ticket), text('Hauptordner'))
  mkdirSync(join(repo, '.scratch/terminal/specs'), { recursive: true })
  writeFileSync(
    join(repo, '.scratch/terminal/specs/plan.md'),
    '# Plan\n\n## Anforderungen\n\n- **A1** · muss · Findet\n'
  )
  await git('add', '.')
  await git('-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '-m', 'Start')
  const worktree = `${repo}.worktrees/terminal`
  await git('worktree', 'add', '-b', 'minimap/terminal/feature', worktree)
  writeFileSync(join(worktree, ticket), text('Worktree'))
  writeFileSync(join(worktree, issues, '07-nur-dort.md'), text('Nur dort').replace('01', '07'))

  // Wie alt das Git dieses Rechners ist, prüft ein anderer Test.
  const gitCli = { ...cli, version: async () => ({ exitCode: 0, stdout: 'git version 2.55.0', stderr: '' }) }
  const { ask } = await serveFolders([repo], { over: { gitCli, gitFiles: nodeGitFiles as never } })
  // Als Erstes gefragt: Auch die Pläne warten den ersten Blick auf die Worktrees ab.
  const { result } = await ask(repo, ['board', 'feature-plans', '--feature', 'terminal'])
  expect(result).toMatchObject({
    plans: [{ requirements: [{ id: 'A1', tickets: [{ title: 'Worktree' }, { title: 'Nur dort' }] }] }]
  })
  const shown = await ask(repo, ['board', 'show'])
  expect(shown).toMatchObject({ ok: true, result: { worktreesKnown: true } })
  const card = (shown.result['tickets'] as { ticket: string; title: string; revision: string }[]).find(
    (one) => one.ticket === ticket
  )!
  expect(card.title).toBe('Worktree')
  const moved = await ask(repo, [
    ...['board', 'move-ticket', '--ticket', ticket],
    ...['--revision', card.revision, '--status', 'ready-for-human']
  ])
  expect(moved).toMatchObject({ ok: true, result: { status: 'ready-for-human', worktreesKnown: true } })
  expect(readFileSync(join(worktree, ticket), 'utf8')).toContain('ready-for-human')
  expect(readFileSync(join(repo, ticket), 'utf8')).toBe(text('Hauptordner'))
  const made = await ask(repo, ['board', 'create-ticket', ...NEW])
  expect(made).toMatchObject({ ok: true, result: { number: '08', worktreesKnown: true } })
}, 30_000)
