/**
 * `board.*` gegen den Kern ohne Fenster (workflow-board/67), gefragt mit der CLI über die Tür: lesen, anlegen, Status
 * setzen, verschieben. Der Ordner ist immer der des Tokens; `--folder` und der Arbeitsordner ändern ihn nicht.
 */
import { platform } from '@src/main/adapters/platform'
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createClientTokens } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import { absolutePath } from '@src/shared/brands'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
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
async function served(folder: string) {
  const clientTokenFile = memoryClientTokenFile()
  const clients = createClientTokens({ file: clientTokenFile, endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const created = await clients.create('Skript', absolutePath(folder))
  if ('reason' in created) throw new Error(created.reason)
  const agentApiAccess = { [folder]: { [`client:${created.entry.clientId}`]: 'control' } }
  writeFileSync(join(run.folder, 'settings.json'), JSON.stringify({ agentApiAccess }))
  const door = memoryAgentDoor()
  const app = serveCore(
    {
      ...parts(platform.id),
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
