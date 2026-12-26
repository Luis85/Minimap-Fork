/**
 * `board.*` gegen den Kern ohne Fenster (workflow-board/67), gefragt mit der CLI über die Tür: lesen, anlegen, Status
 * setzen, verschieben. Der Ordner ist immer der des Tokens; der Arbeitsordner ändert ihn nicht, und ein `--folder`, das
 * nicht dazu gehört, lehnt der Kern ab.
 */
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createClientTokens } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import type { GitAdapters } from '@src/main/ports/git-adapters'
import { absolutePath } from '@src/shared/brands'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { realGitRepo } from '../git/real-git'
import { fakeShell, parts, run, settle, started, useComposeFolder } from './compose-fakes'

useComposeFolder()

/** Ein Projektordner mit den Tickets aus `fixtures/workflow-tracker/`. */
function project(): string {
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-board-')))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  cpSync(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(folder, '.scratch'), { recursive: true })
  return folder
}

/** Jede Datei eines Ordners mit ihrem Inhalt. */
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((file) => [file, readFileSync(file, 'utf8')])

/** `minimap serve` mit einem Client-Token für `folder`, vorab erteilt bis „Steuern“. */
async function served(folder: string, more: Partial<GitAdapters> = {}, others: string[] = []) {
  const clientTokenFile = memoryClientTokenFile()
  const clients = createClientTokens({ file: clientTokenFile, endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const created = await clients.create('Skript', absolutePath(folder))
  if ('reason' in created) throw new Error(created.reason)
  for (const other of others) await clients.create('Anderes', absolutePath(other))
  const agentApiAccess = { [folder]: { [`client:${created.entry.clientId}`]: 'control' } }
  writeFileSync(join(run.folder, 'settings.json'), JSON.stringify({ agentApiAccess }))
  const door = memoryAgentDoor()
  const app = serveCore(
    {
      ...parts(),
      ...more,
      canonicalPath,
      files: environmentFiles,
      agentDoorHost: () => door.host,
      clientTokenFile: () => clientTokenFile
    },
    fakeShell().shell,
    { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: () => {} }
  )
  onTestFinished(() => app.dispose())
  await settle()
  return async (cwd: string, ...args: string[]) => {
    const env = { MINIMAP_CLIENT_TOKEN: created.token }
    const said = await runMinimapCli({ argv: [...args, '--json'], env, cwd, locale: 'de', door: door.client })
    return JSON.parse(String(said.stdout)) as { ok: boolean; reason?: string; result: Record<string, unknown> }
  }
}

/** Wie im echten System: Verweise aufgelöst, ohne Ordner `undefined`. */
const canonicalPath = (path: string) => realpath(path).catch(() => undefined)

const NEW = ['--feature', 'terminal', '--title', 'Neu', '--type', 'task', '--description', 'Etwas.']

it('liest, legt an, setzt den Status, verschiebt und liest das Ergebnis, ohne ein Fenster', async () => {
  const folder = project()
  const ask = await served(folder)
  expect((await ask(folder, 'board', 'show')).result).toMatchObject({ tickets: { length: 4 }, worktreesKnown: false })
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

it('der Arbeitsordner zeigt auf einen fremden Ordner: Er bleibt, wie er ist', async () => {
  const [folder, foreign] = [project(), project()]
  const ask = await served(folder)
  rmSync(join(foreign, '.scratch/agent-inbox'), { recursive: true })
  const before = contentsOf(foreign)
  const shown = await ask(foreign, 'board', 'show')
  expect(shown.result).toMatchObject({ features: { length: 3 }, tickets: { length: 4 } })
  const made = await ask(foreign, 'board', 'create-ticket', ...NEW)
  expect(made).toMatchObject({ ok: true, result: { number: '13' } })
  const { ticket, revision } = made.result
  const to = ['--ticket', String(ticket), '--revision', String(revision), '--status', 'needs-info']
  expect(await ask(foreign, 'board', 'move-ticket', ...to)).toMatchObject({ ok: true })
  expect(contentsOf(foreign)).toEqual(before)
  expect(readFileSync(join(folder, String(ticket)), 'utf8')).toContain('needs-info')
})

it('--folder nennt einen fremden Ordner: outside-scope, und keiner der beiden ändert sich (REL-143)', async () => {
  const [folder, foreign] = [project(), project()]
  const ask = await served(folder)
  const before = [contentsOf(folder), contentsOf(foreign)]
  for (const other of [foreign, join(folder, '..'), join(folder, 'fehlt'), `${folder}-daneben`])
    for (const call of [['show'], ['create-ticket', ...NEW]])
      expect(await ask(folder, 'board', ...call, '--folder', other), other).toMatchObject({
        ok: false,
        reason: 'outside-scope'
      })
  expect([contentsOf(folder), contentsOf(foreign)]).toEqual(before)
})

it('--folder nennt den Ordner des Tokens, einen Unterordner oder einen Verweis darauf: Es geht weiter (REL-143)', async () => {
  const [folder, elsewhere] = [project(), project()]
  const ask = await served(folder)
  symlinkSync(folder, join(elsewhere, 'verweis'), 'junction')
  for (const same of [folder, join(folder, '.scratch'), join(elsewhere, 'verweis'), `${folder}/`, '.scratch/..'])
    expect(await ask(folder, 'board', 'show', '--folder', same), same).toMatchObject({ ok: true })
})

const SOMEONE = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org']

/** Ein Projekt in echtem Git mit einem Worktree neben ihm und einem darin. */
async function projectInGit() {
  const { repo, cli, git } = await realGitRepo()
  cpSync(join(process.cwd(), 'fixtures/workflow-tracker/tracker'), join(repo, '.scratch'), { recursive: true })
  await git('add', '.')
  await git(...SOMEONE, 'commit', '-m', 'Anfang')
  const beside = `${repo}.worktrees/neben`
  const inside = `${repo}/.claude/worktrees/innen`
  await git('worktree', 'add', '-b', 'neben', beside)
  await git('worktree', 'add', '-b', 'innen', inside)
  return { folder: realpathSync.native(repo), beside, inside, more: { gitCli: cli, gitFiles: nodeGitFiles } }
}

it('--folder nennt einen Worktree des Projekts, neben ihm oder darin: Es geht weiter, auch ohne Fenster (RT1)', async () => {
  const { folder, beside, inside, more } = await projectInGit()
  const ask = await served(folder, more)
  for (const worktree of [beside, inside, join(beside, '.scratch')])
    expect(await ask(folder, 'board', 'show', '--folder', worktree), worktree).toMatchObject({ ok: true })
  for (const other of [`${folder}.worktrees`, `${folder}.worktrees/fehlt`])
    expect(await ask(folder, 'board', 'show', '--folder', other), other).toMatchObject({ reason: 'outside-scope' })
}, 30_000)

it('--folder nennt einen gelöschten Worktree, an dessen Stelle heute etwas anderes liegt: outside-scope, und nichts ändert sich (RT4)', async () => {
  const { folder, beside, inside, more } = await projectInGit()
  const other = await realGitRepo()
  await other.git(...SOMEONE, 'commit', '--allow-empty', '-m', 'Anfang')
  const ask = await served(folder, more)
  const replaced: Record<string, (at: string) => unknown> = {
    'leerer Ordner': (at) => mkdirSync(at),
    'nur Tickets': (at) => mkdirSync(join(at, '.scratch'), { recursive: true }),
    'neues Repository': (at) => other.git('init', at),
    Klon: (at) => other.git('clone', '--no-hardlinks', folder, at),
    'fremder Worktree': (at) => other.git('worktree', 'add', '--detach', at)
  }
  for (const [name, make] of Object.entries(replaced)) {
    rmSync(beside, { recursive: true, force: true })
    await make(beside)
    const before = [contentsOf(folder), contentsOf(beside)]
    for (const named of [beside, `${beside}/`])
      for (const call of [['show'], ['create-ticket', ...NEW]])
        expect(await ask(folder, 'board', ...call, '--folder', named), name).toMatchObject({ reason: 'outside-scope' })
    expect([contentsOf(folder), contentsOf(beside)], name).toEqual(before)
  }
  expect(await ask(folder, 'board', 'show', '--folder', inside)).toMatchObject({ ok: true })
}, 60_000)

it('--folder nennt ein eigenes Projekt im Ordner des Tokens: outside-scope, und nichts ändert sich (REL-143)', async () => {
  const folder = project()
  const marked = ['.scratch', '.git', '.minimap', 'ENVIRONMENT.md'].map((mark, at) => {
    const inner = join(folder, 'pakete', `p${at}`)
    mkdirSync(join(inner, 'src'), { recursive: true })
    if (mark.endsWith('.md')) writeFileSync(join(inner, mark), '')
    else mkdirSync(join(inner, mark))
    return inner
  })
  const withToken = join(folder, 'pakete/mit-token')
  mkdirSync(join(withToken, 'src'), { recursive: true })
  const ask = await served(folder, {}, [withToken])
  const before = contentsOf(folder)
  for (const inner of [...marked, withToken])
    for (const named of [inner, join(inner, 'src')])
      for (const call of [['show'], ['create-ticket', ...NEW]])
        expect(await ask(folder, 'board', ...call, '--folder', named), named).toMatchObject({ reason: 'outside-scope' })
  expect(contentsOf(folder)).toEqual(before)
  // Ohne `--folder` und mit dem Ordner darüber geht es weiter wie bisher.
  expect(await ask(withToken, 'board', 'show')).toMatchObject({ ok: true })
  expect(await ask(folder, 'board', 'show', '--folder', join(folder, 'pakete'))).toMatchObject({ ok: true })
})

it('--folder nennt ein eigenes Projekt in einem Worktree: outside-scope (REL-143)', async () => {
  const { folder, beside, inside, more } = await projectInGit()
  const ask = await served(folder, more)
  for (const worktree of [beside, inside]) {
    mkdirSync(join(worktree, 'paket/.scratch'), { recursive: true })
    expect(await ask(folder, 'board', 'show', '--folder', join(worktree, 'paket'))).toMatchObject({
      reason: 'outside-scope'
    })
  }
}, 30_000)
