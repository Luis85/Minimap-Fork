/**
 * Die Workflow-Läufe im ganzen Kern ohne Fenster (workflow-board/77): Was im Projekt geschieht, weckt die Auslöser, und ein
 * laufender Auftrag hält den Kern (E263).
 */
import { rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import { createClientTokens } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { SetupRun } from '@src/main/ports/setup-shell'
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import { createWorkflowLibrary } from '@src/main/workflows'
import { doorTokenRequest } from '@src/shared/agent-api/door-frames'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { memoryFiles } from '@tests/fakes/memory-files'
import { activateGranted, startGranted } from '@tests/support/granted-runs'
import { ok, service, workflow } from '../workflow/runs/runs-harness'
import { fakeShell, host, parts, useComposeFolder } from './compose-fakes'
import { project } from './serve-core.board.testutil'

const seen = vi.hoisted(() => ({ services: undefined as unknown }))
vi.mock('@src/main/environment', async (original) => {
  const real = await original<typeof EnvironmentModule>()
  const createEnvironmentServices: typeof real.createEnvironmentServices = (given) => {
    const made = real.createEnvironmentServices(given)
    seen.services = made
    return made
  }
  return { ...real, createEnvironmentServices }
})

useComposeFolder()
beforeEach(() => void (seen.services = undefined))

const TICKET = '.scratch/bau/issues/01-a.md'
const ticket = (text: string) => `# 01: A

**Type:** task

**Status:** ready-for-agent

${text}
`
const HEAD = 'a'.repeat(40)

/** Ein Schritt, der nur auf einen Menschen wartet: Ein Befehl könnte das Ereignis selbst auslösen. */
const asked: WorkflowNode = { ...service('eins'), kind: 'human', settings: { completion: 'confirmation' } }
const command: WorkflowNode = {
  ...service('eins'),
  settings: {
    rights: 'full',
    action: { kind: 'command', target: 'build' },
    completion: 'result',
    isolation: 'workspace'
  }
}

/** `minimap serve --folder` über ein Projekt im Speicher mit einem veröffentlichten Workflow. */
async function served(step: WorkflowNode, trigger?: Record<string, unknown>, shell?: () => Promise<SetupRun>) {
  // Nicht im Datenordner der App: Dort liest der Kern keine Workflows.
  const folder = absolutePath(project())
  const texts = { '.minimap/workflows/README.md': 'Test', [TICKET]: ticket('alt'), 'docs/a.md': 'alt' }
  const files = { ...memoryFiles(texts), folderAt: async (at: string) => statSync(at).isDirectory() }
  const library = createWorkflowLibrary(files, folder)
  const draft = ok(await library.create({ file: 'Bauen.bpmn', definition: workflow([step], trigger) }))
  const { file } = ok(await library.publish({ file: draft.file, revision: draft.revision, version: 'v1' }))
  const base = parts()
  let branch = 'main'
  const status = async () => gitOutput(`# branch.oid ${HEAD}\0# branch.head ${branch}\0`)
  const answers = {
    version: gitOutput('git version 2.50.0'),
    head: gitOutput(HEAD),
    currentBranch: gitOutput('main'),
    listWorktrees: gitOutput(`worktree ${folder}\nHEAD ${HEAD}\nbranch refs/heads/main\n\n`)
  }
  const gitCli = { ...fakeGitCli(answers), status }
  const kind = async (at: string) => (at === join(folder, '.git') ? ('directory' as const) : undefined)
  const gitFiles = {
    kind,
    readText: async () => undefined,
    realPath: async (at: string) => at,
    directoryId: async (at: string) => at
  } as Partial<typeof base.gitFiles> as typeof base.gitFiles
  // Ein fremder Client mit Token für diesen Ordner: Sein Aufruf merkt, wenn es ihn nicht mehr gibt.
  const clientTokenFile = memoryClientTokenFile()
  const clients = createClientTokens({ file: clientTokenFile, endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const client = ok(await clients.create('Codex', folder))
  const door = memoryAgentDoor()
  const said: string[] = []
  let line = (_line: string): void => undefined
  const app = serveCore(
    {
      ...{ ...base, files, gitCli, gitFiles },
      ...{ agentDoorHost: () => door.host, clientTokenFile: () => clientTokenFile },
      ...(shell && { setupShell: { run: shell } })
    },
    fakeShell().shell,
    {
      onLine: (listener) => void (line = listener),
      onEnd: () => {},
      onSignal: () => {},
      say: (text) => void said.push(text)
    },
    [folder]
  )
  onTestFinished(() => app.dispose())
  const ask = <Answer extends object>(call: (runs: WorkflowRuns) => Promise<Answer>) =>
    (seen.services as EnvironmentServices).use(
      'workflowRuns',
      { caller: { kind: 'external' }, environment: folder },
      call
    )
  await vi.waitFor(() => expect(base.watcher.at(folder)).toBeDefined())
  const { plan } = ok(await ask((runs) => runs.preview({ id: 'bauen', version: 'v1', file })))
  const input = { plan, keys: plan.permissions.map(({ key }) => key), values: {} }
  return {
    ...{ folder, said, ask, input },
    line: (text: string) => line(text),
    /** Welche Umgebungen `core.status` dem Client nennt. */
    async open() {
      await door.client.ask(doorTokenRequest({ grant: { client: client.entry.clientId } }))
      const env = { MINIMAP_CLIENT_TOKEN: client.token }
      const argv = ['core', 'status', '--json']
      const out = await runMinimapCli({ argv, env, cwd: '/', locale: 'de', door: door.client })
      return (JSON.parse(String(out.stdout)) as { result: { environments: string[] } }).result.environments
    },
    runs: async () => ok(await ask((runs) => runs.list())).items,
    async write(at: string, text: string) {
      await files.writeText(folder, entryPath(at), text, 'any')
      for (const watch of base.watcher.watches) if (join(folder, at).startsWith(watch.root)) touch(watch)
      function touch(watch: (typeof base.watcher.watches)[number]) {
        watch.emit({ kind: 'touched', path: join(folder, at) })
      }
    },
    switchBranch: () => void (branch = 'demo')
  }
}

it('ohne Fenster: Eine geänderte Datei weckt den Auslöser, auch nachdem ein Fenster derselben Umgebung schloss', async () => {
  const world = await served(asked, { kind: 'file', path: 'docs/a.md' })
  ok(await world.ask((runs) => activateGranted({ grant: runs.grant, triggers: runs }, world.input)))
  await world.write('docs/a.md', 'neu')
  await vi.waitFor(async () => expect(await world.runs()).toHaveLength(1), { timeout: 5000 })
  host.windowParts.at(-1)?.onEnvironmentOpen?.(world.folder).dispose()
  await world.write('docs/a.md', 'noch neuer')
  await vi.waitFor(async () => expect(await world.runs()).toHaveLength(2), { timeout: 5000 })
})

it('ohne Fenster: Ein geändertes Ticket weckt den Auslöser', async () => {
  const world = await served(asked, { kind: 'event', event: 'ticket.changed' })
  ok(await world.ask((runs) => activateGranted({ grant: runs.grant, triggers: runs }, world.input)))
  // Der erste Blick auf das Board ist der Stand, mit dem verglichen wird.
  await new Promise((done) => setTimeout(done, 400))
  await world.write(TICKET, ticket('neu'))
  await vi.waitFor(async () => expect((await world.runs()).length).toBeGreaterThan(0), { timeout: 5000 })
})

it('ohne Fenster: Ein Branchwechsel im Hauptordner weckt den Auslöser, gemeldet von der Erweiterung Git', async () => {
  const world = await served(asked, { kind: 'event', event: 'git.branch-changed' })
  ok(await world.ask((runs) => activateGranted({ grant: runs.grant, triggers: runs }, world.input)))
  await new Promise((done) => setTimeout(done, 200))
  world.switchBranch()
  await vi.waitFor(async () => expect(await world.runs()).toHaveLength(1), { timeout: 10_000 })
}, 15_000)

it('ein Befehl unterwegs hält den Kern: minimap stop nennt work-running, danach endet er', async () => {
  let finish: (run: SetupRun) => void = () => undefined
  const shell = vi.fn(() => new Promise<SetupRun>((done) => (finish = done)))
  const world = await served(command, undefined, shell)
  ok(await world.ask((runs) => startGranted(runs, world.input)))
  await vi.waitFor(() => expect(shell).toHaveBeenCalledOnce())
  world.line('stop')
  await vi.waitFor(() => expect(world.said).toContain(JSON.stringify({ event: 'busy', reason: 'work-running' })))
  finish({ exitCode: 0 })
  await vi.waitFor(async () => expect((await world.runs())[0]?.run.checkpoints.at(-1)?.state.status).toBe('completed'))
  const before = world.said.length
  world.line('stop')
  await new Promise((done) => setTimeout(done, 300))
  expect(world.said.slice(before).join()).not.toContain('work-running')
})

it('ein Befehl unterwegs hält auch die Umgebung offen, deren Ordner fehlt; danach schließt sie', async () => {
  let finish: (run: SetupRun) => void = () => undefined
  const shell = vi.fn(() => new Promise<SetupRun>((done) => (finish = done)))
  const world = await served(command, undefined, shell)
  ok(await world.ask((runs) => startGranted(runs, world.input)))
  await vi.waitFor(() => expect(shell).toHaveBeenCalledOnce())
  rmSync(world.folder, { recursive: true })
  expect(await world.open()).toEqual([world.folder])
  finish({ exitCode: 0 })
  await vi.waitFor(async () => expect(await world.open()).toEqual([]))
})
