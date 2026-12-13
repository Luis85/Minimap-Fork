import { isRecord } from '@src/shared/util/as-object'
import { describe, it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { startWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { createWorkflowGit, type WorkflowExecution } from '@src/main/workflows'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { memoryFiles } from '@tests/fakes/memory-files'
import { gitCliOn } from '@src/main/adapters/git-cli/git-cli'
import { workflowIsolation } from '@src/shared/workflows/git'
import type { AppData } from '@src/main/ports/app-data'
import type { CheckoutStatus } from '@src/shared/git/checkout-status'

const root = absolutePath('/project')
const tree = absolutePath('/tree')
const hash = 'a'.repeat(40)
const tip = 'b'.repeat(40)
const box = { x: 0, y: 0, width: 40, height: 40 }
function execution(target: string): WorkflowExecution {
  const settings = { rights: 'full', action: { kind: 'git', target, message: 'Test' }, completion: 'result' }
  const node: WorkflowNode = { ...box, id: 'job', kind: 'service', settings }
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
  const start = startWorkflow(definition, 'run')
  if ('reason' in start || !start.commands[0]) throw new Error('Testlauf fehlt')
  const command = start.commands[0]
  return {
    environment: root,
    cwd: tree,
    node,
    command,
    secrets: new Map(),
    run: {
      definition,
      runId: 'run',
      checkpoints: [{ sequence: 1, at: 0, kind: 'start', issued: [command.invocationId], state: start.state }]
    }
  }
}
function setup() {
  let stored: Record<string, unknown> | undefined
  const data: Pick<AppData, 'readChecked' | 'update'> = {
    readChecked: () => ({ ok: true, value: stored }),
    update: (_, apply) => {
      const next = apply(stored)
      if (next === undefined) return
      if (!isRecord(next)) throw new Error('Ungültige Testdaten')
      stored = next
    }
  }
  const cli = fakeGitCli({
    head: gitOutput(hash),
    currentBranch: gitOutput('demo'),
    workflowTip: gitOutput(tip),
    workflowIndex: gitOutput('index'),
    workflowSafe: gitOutput('', 1),
    workflowMerge: gitOutput(''),
    workflowRebase: gitOutput(''),
    workflowCommit: gitOutput(''),
    changedFiles: gitOutput(''),
    listIgnored: gitOutput(''),
    listWorktrees: gitOutput(
      'worktree /project\nHEAD ' +
        hash +
        '\nbranch refs/heads/main\n\nworktree /tree\nHEAD ' +
        hash +
        '\nbranch refs/heads/demo\n\n'
    )
  })
  const status: CheckoutStatus = { changes: 0, conflicts: 0, operation: null, ahead: 0, behind: 0 }
  const create = vi.fn(async () => ({ path: tree, branch: 'demo' }))
  const remove = vi.fn(async () => true)
  const parts = {
    cli,
    data,
    create,
    remove,
    real: async (path: string) => path,
    status: async () => status,
    hash: memoryFiles({}).hash.sha256OfText
  }
  return { ...createWorkflowGit(parts), parts, cli, status, create, remove }
}

describe('Git-Aktionen im Workflow', () => {
  it('erbt die Isolation und bindet einen eigenen Worktree dauerhaft an den Lauf', async () => {
    const { prepareWorkspace, create, parts } = setup()
    const input = execution('merge:main')
    expect(await prepareWorkspace(input)).toEqual({ cwd: tree })
    expect(await createWorkflowGit(parts).prepareWorkspace(input)).toEqual({ cwd: tree })
    expect(create).toHaveBeenCalledOnce()
    input.run.definition.settings = { isolation: 'workspace' }
    expect(await prepareWorkspace(input)).toEqual({ cwd: root })
    const sub = { ...box, id: 'nested', kind: 'subprocess' as const, settings: { isolation: 'worktree' } }
    input.run.definition.nodes.push(sub)
    input.node.parentId = sub.id
    expect(workflowIsolation(input.run.definition, input.node)).toBe('worktree')
  })
  it('trennt parallele Listen und weigert sich, eine verschwundene Arbeitskopie neu anzulegen', async () => {
    const { prepareWorkspace, create, cli } = setup()
    const input = execution('merge:main')
    expect(await prepareWorkspace(input)).toEqual({ cwd: tree })
    create.mockResolvedValueOnce({ path: absolutePath('/tree-2'), branch: 'other' })
    cli.listWorktrees = async () => gitOutput('worktree /tree-2\nHEAD ' + hash + '\nbranch refs/heads/other\n\n')
    const other = { ...input, command: { ...input.command, itemId: 'zweig' } }
    expect(await prepareWorkspace(other)).toEqual({ cwd: '/tree-2' })
    expect(await prepareWorkspace(input)).toHaveProperty('reason')
    expect(create).toHaveBeenCalledTimes(2)
  })
  it.each(['commit:HEAD', 'merge:main', 'rebase:main'])(
    'verlangt für %s eine ausdrückliche Bestätigung desselben Stands',
    async (target) => {
      const { executor, cli } = setup()
      const input = execution(target)
      const answer = (await executor.execute(input)).value
      if (answer.kind !== 'ask') throw new Error('Rückfrage fehlt')
      expect(cli.calls.some((c) => ['workflowCommit', 'workflowMerge', 'workflowRebase'].includes(c.command))).toBe(
        false
      )
      const resume = {
        ...input,
        command: { ...input.command, kind: 'resume' as const, answer: 'confirm' },
        questionId: answer.questionId
      }
      expect((await executor.execute(resume)).value.kind).toBe('complete')
      cli.head = async () => gitOutput(tip)
      expect((await executor.execute(resume)).value.kind).toBe('reject')
    }
  )
  it('verweigert das Aufräumen mit offener Arbeit und löscht auch bei Abbruch nichts', async () => {
    const { status, executor, prepareWorkspace, remove } = setup()
    const input = execution('cleanup:worktree')
    await prepareWorkspace(execution('commit:HEAD'))
    const ask = (await executor.execute(input)).value
    if (ask.kind !== 'ask') throw new Error('Rückfrage fehlt')
    status.changes = 1
    expect(
      (
        await executor.execute({
          ...input,
          command: { ...input.command, kind: 'resume', answer: 'confirm' },
          questionId: ask.questionId
        })
      ).value.kind
    ).toBe('reject')
    expect(remove).not.toHaveBeenCalled()
    status.changes = 0
    expect(
      (
        await executor.execute({
          ...input,
          command: { ...input.command, kind: 'resume', answer: 'reject' },
          questionId: ask.questionId
        })
      ).value.kind
    ).toBe('reject')
    expect(remove).not.toHaveBeenCalled()
  })
  it('zeigt Konflikte und überlässt die Auflösung dem Menschen', async () => {
    const { executor, status } = setup()
    status.conflicts = 1
    const input = execution('merge:main')
    const answer = (await executor.execute(input)).value
    expect(answer).toMatchObject({ kind: 'ask' })
    expect((await executor.execute(execution('compare:main'))).value).toMatchObject({
      kind: 'complete',
      outputs: { conflicts: 1 }
    })
  })
  it('setzt nach geklärtem Merge-Konflikt ohne zweiten Merge fort', async () => {
    const { executor, cli, status } = setup()
    const input = execution('merge:main')
    const merge = vi.fn(async () => {
      status.conflicts = 1
      return gitOutput('', 1)
    })
    cli.workflowMerge = merge
    cli.isMerged = async () => gitOutput('')
    async function confirm(questionId: string) {
      return (
        await executor.execute({
          ...input,
          questionId,
          command: { ...input.command, kind: 'resume', answer: 'confirm' }
        })
      ).value
    }
    const first = (await executor.execute(input)).value
    if (first.kind !== 'ask') throw new Error('Bestätigung fehlt')
    const blocked = await confirm(first.questionId)
    if (blocked.kind !== 'ask') throw new Error('Konflikt fehlt')
    const again = await confirm(blocked.questionId)
    if (again.kind !== 'ask') throw new Error('Abgleich fehlt')
    status.conflicts = 0
    expect((await confirm(again.questionId)).kind).toBe('complete')
    expect(merge).toHaveBeenCalledOnce()
  })
  it('verweigert fremde Einstellungen, ungeprüfte Änderungen und verlorene Rechte', async () => {
    const { executor, cli, prepareWorkspace, create } = setup()
    const input = execution('commit:HEAD')
    expect(await prepareWorkspace({ ...input, stillAllowed: async () => false })).toHaveProperty('reason')
    expect(create).not.toHaveBeenCalled()
    cli.workflowSafe = async () => gitOutput('core.hooksPath')
    expect(await prepareWorkspace(input)).toHaveProperty('reason')
    expect((await executor.execute(input)).value.kind).toBe('reject')
    expect(create).not.toHaveBeenCalled()
  })
  it('übergibt nur validierte Hashes als Ziele und keine freien Git-Argumente', async () => {
    const runGit = vi.fn(async () => gitOutput(''))
    const cli = gitCliOn({ runGit })
    expect(await cli.workflowMerge('/tree', '--help')).toEqual({ reason: 'refused' })
    expect(await cli.workflowRebase('/tree', 'main')).toEqual({ reason: 'refused' })
    expect(await cli.workflowTip('/tree', '-C')).toEqual({ reason: 'refused' })
    expect(runGit).not.toHaveBeenCalled()
    await cli.workflowMerge('/tree', tip)
    expect(runGit).toHaveBeenCalledWith(
      expect.arrayContaining(['merge', tip]),
      expect.objectContaining({ cwd: '/tree' })
    )
  })
})
