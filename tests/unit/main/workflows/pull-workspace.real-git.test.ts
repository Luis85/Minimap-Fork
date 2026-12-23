/**
 * Der Worktree eines Pull Requests mit echtem Git (workflows/74): vorhanden, geändert, im Haupt-Checkout, neu angelegt
 * und beim zweiten Schritt. Alles in einem Wegwerf-Repository.
 */
import { realpath, writeFile } from 'node:fs/promises'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { gitWorkflow } from '@src/main/git'
import { createWorkflowGit } from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { startWorkflow } from '@src/shared/workflows/engine'
import { pullOriginSchema } from '@src/shared/workflows/pull-origin'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { memoryAppData } from '@tests/fakes/app-data'
import { realGitRepo } from '../git/real-git'

const box = { x: 0, y: 0, width: 40, height: 40 }
const node: WorkflowNode = {
  ...box,
  id: 'job',
  kind: 'prompt',
  settings: { prompt: 'Setze um', completion: 'confirmation', rights: 'workspace' }
}
const definition: WorkflowDefinition = {
  id: 'wf',
  name: 'Test',
  version: 'v1',
  nodes: [{ ...box, id: 's', kind: 'start' }, node, { ...box, id: 'e', kind: 'end' }],
  lanes: [],
  flows: [
    { id: 'one', sourceId: 's', targetId: 'job' },
    { id: 'two', sourceId: 'job', targetId: 'e' }
  ]
}

async function setup() {
  const { repo, cli, git } = await realGitRepo()
  const root = absolutePath(repo)
  await git('config', 'user.name', 'Test')
  await git('config', 'user.email', 'test@example.invalid')
  await git('commit', '--allow-empty', '-m', 'Start')
  const slash = (path: string) => path.replaceAll('\\', '/')
  const made = repo + '-neu'
  const create = vi.fn<Parameters<typeof createWorkflowGit>[0]['create']>(async (at, base, _short, signal, pull) => {
    if (!pull) return undefined
    const run = await cli.addWorktree(at, { path: made, base, ...pull }, signal)
    return 'exitCode' in run && run.exitCode === 0 ? { path: made, branch: pull.branch } : undefined
  })
  const { prepareWorkspace } = createWorkflowGit({
    git: gitWorkflow(cli),
    data: jsonWorkflows(memoryAppData().appData),
    create,
    remove: async () => false,
    real: async (path) => slash(await realpath(path)),
    status: async () => null,
    hash: sha256OfText
  })
  const prepare = (runId: string, kind: 'execute' | 'resume' = 'execute') => {
    const start = startWorkflow(definition, runId)
    if ('reason' in start || !start.commands[0]) throw new Error('Testlauf fehlt')
    const issued = start.commands[0]
    const pull = v.parse(pullOriginSchema, { number: '2', branch: 'feature/2' })
    return prepareWorkspace({
      environment: root,
      node,
      command: { ...issued, kind } as typeof issued,
      run: {
        definition,
        runId,
        pull,
        checkpoints: [{ sequence: 1, at: 0, kind: 'start', issued: [issued.invocationId], state: start.state }]
      }
    })
  }
  return { repo, git, made, create, prepare }
}

it('nimmt den vorhandenen sauberen Worktree des Branches und behält ihn trotz eigener Änderungen', async () => {
  const { repo, git, create, prepare } = await setup()
  const tree = repo + '-da'
  await git('worktree', 'add', '-b', 'feature/2', tree)
  expect(await prepare('a')).toEqual({ cwd: tree })
  await writeFile(tree + '/neu.txt', 'von der Session des Laufs')
  expect(await prepare('a')).toEqual({ cwd: tree })
  expect(await prepare('a', 'resume')).toEqual({ cwd: tree })
  // Für einen anderen Lauf sind es fremde Änderungen.
  expect(await prepare('b')).toEqual({ reason: 'worktree-changed' })
  expect(create).not.toHaveBeenCalled()
})

it('rührt einen Branch im Haupt-Checkout nicht an', async () => {
  const { git, create, prepare } = await setup()
  await git('switch', '-c', 'feature/2')
  expect(await prepare('a')).toEqual({ reason: 'branch-in-main' })
  expect(create).not.toHaveBeenCalled()
  expect((await git('branch', '--show-current')).trim()).toBe('feature/2')
})

it('legt einen fehlenden Worktree vom lokalen Branch an', async () => {
  const { git, made, prepare } = await setup()
  await git('branch', 'feature/2')
  expect(await prepare('a')).toEqual({ cwd: made })
  expect((await git('-C', made, 'branch', '--show-current')).trim()).toBe('feature/2')
})

it('legt den Branch vom Stand bei origin an, wenn es ihn lokal nicht gibt', async () => {
  const { git, made, prepare } = await setup()
  const tip = (await git('commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'Pull Request')).trim()
  await git('update-ref', 'refs/remotes/origin/feature/2', tip)
  expect(await prepare('a')).toEqual({ cwd: made })
  expect((await git('-C', made, 'rev-parse', 'HEAD')).trim()).toBe(tip)
})

it('nennt den fehlenden Branch, statt vom Hauptstand zu arbeiten', async () => {
  const { create, prepare } = await setup()
  expect(await prepare('a')).toEqual({ reason: 'worktree-missing' })
  expect(create).not.toHaveBeenCalled()
})
