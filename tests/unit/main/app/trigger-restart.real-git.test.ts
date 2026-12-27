/**
 * Ein Neustart ohne Fenster löst nichts aus, wenn sich nichts änderte (workflow-board/77): Steht ein Ticket im Worktree
 * anders als im Hauptordner, nahm der Kern erst die eine, dann die andere Fassung und meldete `ticket.changed`. Mit
 * echtem Git, denn nur dort kennt der Kern die Worktrees erst nach dem Board.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { fileWatcher } from '@src/main/adapters/chokidar/file-watcher'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { platform } from '@src/main/adapters/platform'
import { serveCore } from '@src/main/app/serve-core'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import { createWorkflowLibrary } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { activateGranted } from '@tests/support/granted-runs'
import { realGitRepo } from '../git/real-git'
import { ok, service, workflow } from '../workflow/runs/runs-harness'
import { fakeShell, parts, useComposeFolder } from './compose-fakes'

const seen = vi.hoisted(() => ({ services: undefined as undefined | EnvironmentServices }))
vi.mock('@src/main/environment', async (original) => {
  const real = await original<typeof EnvironmentModule>()
  return {
    ...real,
    createEnvironmentServices: (given: never) => (seen.services = real.createEnvironmentServices(given) as never)
  }
})
useComposeFolder()

const TICKET = '.scratch/bau/issues/01-a.md'
const text = (body: string) => `# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n\n${body}\n`
const SLOW = { timeout: 20_000, interval: 100 }

it.each([
  ['', undefined],
  [' und gescheitertem erstem Blick auf die Worktrees', 'listing'],
  [' und Git, das erst nicht antwortet,', 'version']
])(
  'mit abweichendem Worktree%s startet erst die nächste echte Änderung einen Lauf',
  async (_name, failure) => {
    const { repo, cli, git } = await realGitRepo()
    const worktree = `${repo}.worktrees/bau`
    const folder = absolutePath(repo)
    mkdirSync(dirname(join(repo, TICKET)), { recursive: true })
    writeFileSync(join(repo, TICKET), text('haupt'))
    const library = createWorkflowLibrary(environmentFiles, folder)
    const asked = { ...service('eins'), kind: 'human' as const, settings: { completion: 'confirmation' } }
    const definition = workflow([asked], { kind: 'event', event: 'ticket.changed' })
    const draft = ok(await library.create({ file: 'Bauen.bpmn', definition }))
    const { file } = ok(await library.publish({ file: draft.file, revision: draft.revision, version: 'v1' }))
    await git('add', '.')
    await git('-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '-m', 'Start')
    await git('worktree', 'add', '-b', 'minimap/bau/feature', worktree)
    writeFileSync(join(worktree, TICKET), text('worktree'))

    // Dieselbe Fassung von Git wie in den anderen Tests ohne Fenster: Minimap verlangt eine neuere als manche CI hat.
    let failing = 0
    let silent = 0
    const listWorktrees: typeof cli.listWorktrees = async (...given) =>
      failing-- > 0 ? ({ exitCode: 128, stdout: '', stderr: 'timeout' } as never) : cli.listWorktrees(...given)
    const gitCli = {
      ...cli,
      listWorktrees,
      version: async () => {
        if (silent-- > 0) return { reason: 'timeout' }
        return { exitCode: 0, stdout: 'git version 2.55.0', stderr: '' }
      }
    }
    const given = {
      ...parts(platform.id),
      files: environmentFiles,
      gitCli,
      gitFiles: nodeGitFiles,
      watcher: fileWatcher
    } as never
    const output = { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: () => {} }
    const start = () => serveCore(given, fakeShell().shell, output as never, [folder])
    const ask = <T>(run: (runs: WorkflowRuns) => Promise<T>) =>
      seen.services!.use('workflowRuns', { caller: { kind: 'owner' }, environment: folder }, run)
    const count = async () => ok(await ask((runs) => runs.list())).items.length
    /** Das Board zeigt die Fassung im Worktree, und seine Stände sind verglichen. */
    const settled = () => new Promise((done) => setTimeout(done, 2_500))
    let app = start()
    onTestFinished(() => app.dispose())
    await settled()
    const { plan } = ok(await ask((runs) => runs.preview({ id: 'bauen', version: 'v1', file })))
    const keys = plan.permissions.map(({ key }) => key)
    const activate = (runs: WorkflowRuns) =>
      activateGranted({ grant: runs.grant, triggers: runs }, { plan, keys, values: {} })
    ok(await ask(activate))

    await app.dispose()
    if (failure === 'listing') failing = 1
    if (failure === 'version') silent = 1
    app = start()
    await settled()
    expect([failing, silent].every((left) => left <= 0)).toBe(true)
    expect(await count()).toBe(0)
    // Nach einem gescheiterten Blick vergleicht es erst ab dem nächsten, fünf Sekunden später.
    if (failure) await new Promise((done) => setTimeout(done, 5_000))
    expect(await count()).toBe(0)
    // Der Auslöser lebt: Eine echte Änderung im Worktree startet genau einen Lauf.
    writeFileSync(join(worktree, TICKET), text('geändert'))
    await vi.waitFor(async () => expect(await count()).toBe(1), SLOW)
  },
  60_000
)
