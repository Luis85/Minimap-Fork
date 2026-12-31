/**
 * Beendete Läufe, deren Worktree der Löschschutz hält, über die Takte der Umgebung (remote-control/538): mit echtem Git,
 * echten Dateien und dem Schutz, wie der Zusammenbau ihn anlegt. Gezählt wird, was je Takt an Akten gelesen wird.
 */
import { access, copyFile, mkdir, realpath, writeFile } from 'node:fs/promises'
import * as v from 'valibot'
import { expect, it, onTestFinished, vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { pathPlatform } from '@src/main/adapters/platform'
import { createRemovalProtection } from '@src/main/app/pr-removal'
import { gitWorkflow } from '@src/main/git'
import { createWorktreeMemory } from '@src/main/git/worktree-memory'
import { createWorktreeRemoval } from '@src/main/git/worktree-removal'
import { createWorkContexts } from '@src/main/work-contexts'
import { createWorkflowGit } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { parseWorktreeList } from '@src/shared/git/worktree-output'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { pullOriginSchema } from '@src/shared/workflows/pull-origin'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { recorded } from '@tests/support/pull-request-records'
import { realGitRepo } from '../git/real-git'

vi.setConfig({ testTimeout: 60_000 })

const offline = async () => ({ reason: 'offline' as const })
const RECORDS = '.minimap/pull-requests'
/** Erst danach hat eine frische Datei einen Stempel, und erst damit gilt Gemerktes. */
const SETTLED_MS = 3_300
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

/** Drei beendete Läufe; in jedem ihrer Worktrees weicht eine der fünf Akten vom Hauptordner ab. */
async function setup() {
  const { repo, cli, git } = await realGitRepo()
  const root = absolutePath(repo)
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  await mkdir(`${repo}/${RECORDS}`, { recursive: true })
  const put = (folder: string, id: string, title: string) =>
    writeFile(`${folder}/${RECORDS}/${id}.md`, Object.values(recorded(id, { title }).file)[0]!)
  for (const id of ['a', 'b', 'c', 'd', 'e']) await put(repo, `pr-${id}`, 'Gleich')
  await git('add', '.')
  await git('commit', '-m', 'Start')
  await git('clone', '--bare', repo, repo + '-origin.git')
  await git('remote', 'add', 'origin', repo + '-origin.git')
  await git('push', 'origin', 'main:feature/2')
  const commit = (await git('rev-parse', 'HEAD')).trim()

  let reads = 0
  const files: typeof environmentFiles = {
    ...environmentFiles,
    readText(folder, path, ...rest) {
      if (path.startsWith(RECORDS)) reads++
      return environmentFiles.readText(folder, path, ...rest)
    }
  }
  const { appData } = memoryAppData()
  const data = jsonWorkflows(appData)
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  onTestFinished(() => workContexts.dispose())
  const port = fakeGit()
  port.workflow.listWorktrees = gitWorkflow(cli, { files: nodeGitFiles, platform: pathPlatform }).listWorktrees
  port.nativeFolders.list = async () => {
    const trees = parseWorktreeList(await git('worktree', 'list', '--porcelain')) ?? []
    return { value: trees.map(({ path }) => ({ key: path, path: absolutePath(path), busy: false })) }
  }
  const protectRemoval = vi.fn(
    createRemovalProtection(
      {
        ...{ files, workContexts, workflows: data, prProfile: jsonPullRequests(appData) },
        ports: { pullRequestGit: { ...githubOnly, inspect: offline, sync: offline, run: offline } }
      },
      () => port
    )
  )
  const memory = createWorktreeMemory(jsonWorktrees(fakeAppData()), { error: vi.fn() }, pathPlatform)
  const removal = createWorktreeRemoval(
    {
      ...{ cli, files: nodeGitFiles, platform: pathPlatform, log: { error: vi.fn() }, protectRemoval },
      reserveCleanup: () => ({ dispose: vi.fn() })
    },
    memory,
    vi.fn()
  )
  const shells: string[] = []
  const activity = {
    sessions: { environmentSessions: async () => [] },
    terminals: { isStartingIn: () => false, isResuming: () => false, shellFolders: () => shells }
  }
  const clock = { at: 0 }
  let made = 0
  const create = () =>
    createWorkflowGit({
      git: gitWorkflow(cli, { files: nodeGitFiles, platform: pathPlatform }),
      ...{ data, now: () => clock.at },
      async create(at, base, _short, signal) {
        const branch = 'minimap/' + ++made
        const path = `${repo}-check-${made}`
        const added = await cli.addWorktree(at, { path, base, branch }, signal)
        if (!('exitCode' in added) || added.exitCode !== 0) return undefined
        memory.remember(at, path, { owner: { kind: 'none' }, base })
        return { path, branch }
      },
      remove: async () => false,
      discard: (at, tree, head) => removal.discardOfRun(at, tree, head, activity),
      furnish: async () => undefined,
      automatic: () => false,
      occupy: async () => ({ dispose: () => undefined }),
      real: async (path) => (await realpath(path)).replaceAll('\\', '/'),
      status: async () => null,
      hash: sha256OfText
    })
  const workflow = { git: create() }
  const runs: WorkflowRun[] = []
  const trees: string[] = []
  for (const runId of ['eins', 'zwei', 'drei']) {
    const start = startWorkflow(definition, runId)
    if ('reason' in start || !start.commands[0]) throw new Error('Testlauf fehlt')
    const pull = v.parse(pullOriginSchema, { number: '2', branch: 'feature/2', commit })
    const state = { ...start.state, status: 'completed' as const }
    const run: WorkflowRun = {
      ...{ definition, runId, pull },
      checkpoints: [{ sequence: 1, at: 0, kind: 'start', issued: [], state }]
    }
    const prepared = await workflow.git.prepareWorkspace({ environment: root, node, command: start.commands[0], run })
    if (!('cwd' in prepared)) throw new Error(prepared.reason)
    await put(prepared.cwd, 'pr-e', 'Nur hier')
    runs.push(run)
    trees.push(prepared.cwd)
  }
  await new Promise((done) => setTimeout(done, SETTLED_MS))
  /** Ein Takt, `after` Millisekunden nach dem letzten: wie viele Akten er las und wie oft er den Schutz fragte. */
  async function tick(after = 5_000) {
    clock.at += after
    reads = 0
    protectRemoval.mockClear()
    await workflow.git.releaseWorkspaces(root, () => runs)
    return { reads, asked: protectRemoval.mock.calls.length }
  }
  const standing = () =>
    Promise.all(
      trees.map((path) =>
        access(path).then(
          () => true,
          () => false
        )
      )
    )
  /** Die Akte wieder wie im Hauptordner. */
  const same = (folder: string, id: string) => copyFile(`${repo}/${RECORDS}/${id}.md`, `${folder}/${RECORDS}/${id}.md`)
  return { tick, standing, same, shells, protectRemoval, trees, runs, restart: () => (workflow.git = create()) }
}

it('ohne Änderung liest ein weiterer Takt keine Akte, und die geschützten Worktrees bleiben', async () => {
  const { tick, standing } = await setup()
  await tick()
  // Weit auseinander, damit jeder Takt den Schutz wirklich fragt.
  const later = [await tick(600_000), await tick(600_000), await tick(600_000)]
  expect(later.map(({ asked }) => asked)).toEqual([3, 3, 3])
  expect(later.map(({ reads }) => reads)).toEqual([0, 0, 0])
  expect(await standing()).toEqual([true, true, true])
})

it('versucht es nach dem nächsten Takt immer seltener, höchstens alle fünf Minuten, und nach einem Neustart sofort', async () => {
  const { tick, restart } = await setup()
  const tries: number[] = []
  for (let at = 0; at < 1_500; at += 5) if ((await tick()).asked) tries.push(at)
  expect(tries).toEqual([0, 5, 15, 35, 75, 155, 315, 615, 915, 1215])
  restart()
  expect((await tick()).asked).toBe(3)
})

it('ein neuer Stand des Laufs versucht es sofort', async () => {
  const { tick, runs } = await setup()
  for (let i = 0; i < 2; i++) await tick()
  expect((await tick()).asked).toBe(0)
  const [first] = runs
  runs[0] = { ...first!, checkpoints: [...first!.checkpoints, { ...first!.checkpoints[0]!, sequence: 2 }] }
  expect((await tick(0)).asked).toBe(1)
})

it('gleicht die Akte dem Hauptordner wieder, geht der Worktree beim nächsten Versuch, die anderen bleiben', async () => {
  const { tick, standing, same, trees } = await setup()
  await tick()
  await tick(600_000)
  await same(trees[1]!, 'pr-e')
  const { reads } = await tick(600_000)
  expect(await standing()).toEqual([true, false, true])
  // Vor dem Entfernen sah der Schutz selbst nach, in allen vier Ordnern.
  expect(reads).toBeGreaterThanOrEqual(20)
})

it('solange ein Terminal darin offen ist, fragt kein Versuch den Schutz, und nichts wird entfernt', async () => {
  const { tick, standing, same, trees, shells } = await setup()
  for (const tree of trees) await same(tree, 'pr-e')
  shells.push(...trees)
  expect(await tick()).toEqual({ reads: 0, asked: 0 })
  expect(await standing()).toEqual([true, true, true])
  shells.length = 0
  await tick()
  expect(await standing()).toEqual([false, false, false])
})

it('öffnet ein Terminal erst, während der Schutz prüft, wird trotzdem nichts entfernt', async () => {
  const { tick, standing, same, trees, shells, protectRemoval } = await setup()
  for (const tree of trees) await same(tree, 'pr-e')
  const ask = protectRemoval.getMockImplementation()!
  protectRemoval.mockImplementation(async (...asked) => {
    const kept = await ask(...asked)
    shells.push(...trees)
    return kept
  })
  // Der Schutz gab den ersten frei; die beiden anderen hält schon die Prüfung davor.
  expect((await tick()).asked).toBe(1)
  expect(await protectRemoval.mock.results[0]?.value).toBe(false)
  expect(await standing()).toEqual([true, true, true])
})
