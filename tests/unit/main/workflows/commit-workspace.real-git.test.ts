/**
 * Der eigene Worktree eines Laufs an einem Commit (checks/05) mit echtem Git: Er steht genau auf dem Commit des
 * Ereignisses, der Ordner des Pull Requests bleibt, wie er ist, und nach dem Lauf ist nichts mehr da.
 */
import { access, readFile, realpath, writeFile } from 'node:fs/promises'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { pathPlatform } from '@src/main/adapters/platform'
import { gitWorkflow } from '@src/main/git'
import { createWorktreeMemory } from '@src/main/git/worktree-memory'
import { createWorktreeRemoval } from '@src/main/git/worktree-removal'
import { createWorkflowGit } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { pullOriginSchema } from '@src/shared/workflows/pull-origin'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { realGitRepo } from '../git/real-git'

// Viele Aufrufe von Git je Fall; unter Last dauert jeder einige Zehntelsekunden.
vi.setConfig({ testTimeout: 60_000 })

const box = { x: 0, y: 0, width: 40, height: 40 }
const node: WorkflowNode = {
  ...{ ...box, id: 'script', kind: 'service' },
  settings: { action: { kind: 'script', target: 'lint.mjs' }, completion: 'result', rights: 'full' }
}
const definition: WorkflowDefinition = {
  ...{ id: 'checks:lint', name: 'Lint', version: 'v1', lanes: [] },
  nodes: [{ ...box, id: 's', kind: 'start' }, node, { ...box, id: 'e', kind: 'end' }],
  flows: [
    { id: 'one', sourceId: 's', targetId: 'script' },
    { id: 'two', sourceId: 'script', targetId: 'e' }
  ]
}

async function setup() {
  const { repo, cli, git } = await realGitRepo()
  const root = absolutePath(repo)
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  await writeFile(repo + '/stand.txt', 'main')
  await git('add', '.')
  await git('commit', '-m', 'Start')
  const origin = repo + '-origin.git'
  await git('clone', '--bare', repo, origin)
  await git('remote', 'add', 'origin', origin)
  // Der Worktree des Pull Requests, in dem gerade jemand arbeitet.
  const agent = repo + '-agent'
  await git('worktree', 'add', '-b', 'feature/2', agent)
  const push = async (text: string) => {
    await writeFile(agent + '/stand.txt', text)
    await git('-C', agent, 'commit', '-am', text)
    await git('-C', agent, 'push', 'origin', 'feature/2')
    return (await git('-C', agent, 'rev-parse', 'HEAD')).trim()
  }
  const memory = createWorktreeMemory(jsonWorktrees(fakeAppData()), { error: vi.fn() }, pathPlatform)
  const shells: string[] = []
  const activity = {
    sessions: { environmentSessions: async () => [] },
    terminals: { isStartingIn: () => false, isResuming: () => false, shellFolders: () => shells }
  }
  const sources = {
    ...{ cli, files: nodeGitFiles, platform: pathPlatform, log: { error: vi.fn() } },
    reserveCleanup: () => ({ dispose: vi.fn() })
  }
  const removal = createWorktreeRemoval(sources, memory, vi.fn())
  const furnish = vi.fn(async () => undefined)
  let made = 0
  const data = jsonWorkflows(memoryAppData().appData)
  const { prepareWorkspace, releaseWorkspaces } = createWorkflowGit({
    git: gitWorkflow(cli, { files: nodeGitFiles, platform: pathPlatform }),
    data,
    async create(at, base, _short, signal) {
      const branch = 'minimap/' + ++made
      const path = `${repo}-check-${made}`
      const added = await cli.addWorktree(at, { path, base, branch }, signal)
      if (!('exitCode' in added) || added.exitCode !== 0) return undefined
      memory.remember(at, path, { owner: { kind: 'none' }, base })
      return { path, branch }
    },
    remove: async () => false,
    discard: (at, tree, commit) => removal.discardOfRun(at, tree, commit, activity),
    furnish,
    automatic: () => false,
    occupy: async () => ({ dispose: () => undefined }),
    real: async (path) => (await realpath(path)).replaceAll('\\', '/'),
    status: async () => null,
    hash: sha256OfText
  })
  function run(runId: string, commit: string, more: object = {}): WorkflowRun {
    const start = startWorkflow(definition, runId)
    if ('reason' in start) throw new Error('Testlauf fehlt')
    const pull = v.parse(pullOriginSchema, { number: '2', branch: 'feature/2', commit, ...more })
    const issued = start.commands.map(({ invocationId }) => invocationId)
    return { definition, runId, pull, checkpoints: [{ sequence: 1, at: 0, kind: 'start', issued, state: start.state }] }
  }
  async function prepare(one: WorkflowRun) {
    const start = startWorkflow(definition, one.runId)
    if ('reason' in start || !start.commands[0]) throw new Error('Testlauf fehlt')
    const prepared = await prepareWorkspace({ environment: root, node, command: start.commands[0], run: one })
    if (!('cwd' in prepared)) throw new Error(prepared.reason)
    return prepared.cwd
  }
  const ended = (one: WorkflowRun): WorkflowRun => ({
    ...one,
    checkpoints: one.checkpoints.map((point) => ({ ...point, state: { ...point.state, status: 'completed' } }))
  })
  const release = (...runs: WorkflowRun[]) => releaseWorkspaces(root, () => runs)
  const branches = async () => (await git('branch', '--format=%(refname:short)', '--list', 'minimap/*')).trim()
  return { git, agent, push, run, prepare, ended, release, branches, furnish, shells }
}
const there = (path: string) =>
  access(path).then(
    () => true,
    () => false
  )

it('prüft den Commit des Ereignisses, auch nach einem neueren, und lässt den Ordner des Agenten in Ruhe', async () => {
  const { git, agent, push, run, prepare, furnish } = await setup()
  const first = await push('eins')
  const second = await push('zwei')
  await writeFile(agent + '/entwurf.txt', 'nicht committet')
  const cwd = await prepare(run('a', first))
  expect(cwd).not.toBe(agent)
  expect((await git('-C', cwd, 'rev-parse', 'HEAD')).trim()).toBe(first)
  expect(await readFile(cwd + '/stand.txt', 'utf8')).toBe('eins')
  expect(furnish).toHaveBeenCalledOnce()
  expect((await git('-C', agent, 'rev-parse', 'HEAD')).trim()).toBe(second)
  expect(await readFile(agent + '/entwurf.txt', 'utf8')).toBe('nicht committet')
})

it('der Lauf und die von ihm aufgerufenen teilen den Worktree, ein anderer Lauf bekommt einen neuen', async () => {
  const { push, run, prepare, furnish } = await setup()
  const commit = await push('eins')
  const cwd = await prepare(run('a', commit))
  expect(await prepare(run('kind', commit, { owner: 'a' }))).toBe(cwd)
  expect(furnish).toHaveBeenCalledOnce()
  expect(await prepare(run('b', commit))).not.toBe(cwd)
})

it('nach dem Ende gehen Worktree, Hinterlassenes und Branch, davor und beim Ende eines aufgerufenen Laufs nicht', async () => {
  const { agent, push, run, prepare, ended, release, branches } = await setup()
  const commit = await push('eins')
  const one = run('a', commit)
  const cwd = await prepare(one)
  await writeFile(cwd + '/protokoll.txt', 'vom Skript')
  await writeFile(cwd + '/stand.txt', 'vom Skript geändert')
  await release(one, ended(run('kind', commit, { owner: 'a' })))
  expect(await there(cwd)).toBe(true)
  await release(ended(one))
  expect(await there(cwd)).toBe(false)
  expect(await branches()).toBe('')
  expect(await there(agent)).toBe(true)
  // Ein weiterer Takt findet nichts mehr.
  await release(ended(one))
})

it('solange ein Terminal darin offen ist, bleibt er; der nächste Takt holt es nach', async () => {
  const { push, run, prepare, ended, release, shells } = await setup()
  const one = run('a', await push('eins'))
  const cwd = await prepare(one)
  shells.push(cwd)
  await release(ended(one))
  expect(await there(cwd)).toBe(true)
  shells.pop()
  await release(ended(one))
  expect(await there(cwd)).toBe(false)
})

it('hat jemand auf seinem Branch committet, bleibt der Branch', async () => {
  const { git, push, run, prepare, ended, release, branches } = await setup()
  const one = run('a', await push('eins'))
  const cwd = await prepare(one)
  await git('-C', cwd, 'commit', '--allow-empty', '-m', 'Von Hand')
  await release(ended(one))
  expect(await there(cwd)).toBe(false)
  expect(await branches()).toBe('minimap/1')
})

it('ein für einen Worktree gestarteter Lauf arbeitet dort und nie ersatzweise im Hauptordner (checks/13)', async () => {
  const { git, agent, push, run, prepare } = await setup()
  await push('eins')
  const { pull: _pull, ...plain } = run('a', 'a'.repeat(40))
  const own = { ...plain, worktree: absolutePath(agent) }
  const shared = { ...own, definition: { ...definition, settings: { isolation: 'workspace' } } }
  expect(await prepare(shared)).toBe(agent)
  // Ein Schritt mit eigenem Worktree zweigt von dessen Stand ab.
  expect(await readFile((await prepare(own)) + '/stand.txt', 'utf8')).toBe('eins')
  await git('worktree', 'remove', '--force', agent)
  await expect(prepare(shared)).rejects.toThrow('worktree-missing')
})
