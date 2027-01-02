/** Eigene Checks eines Pull Requests am Handy (checks/23): freigeben, starten und beurteilen im Ordner seines Branches. */
import { expect, it, vi } from 'vitest'
import { checkDeviceHandlers } from '@src/main/agent-api/devices/check-handlers'
import { askWorkflows } from '@src/main/ipc/plugins/checks/ask-workflows'
import { checkOverview } from '@src/main/ipc/plugins/checks/overview'
import { createInteractiveExecutor } from '@src/main/workflows'
import type { Measurement } from '@src/shared/checks/measurements'
import { entryPath } from '@src/shared/brands'
import type { RemoteCheck } from '@src/shared/remote/checks'
import type { GrantRequest } from '@src/shared/workflows/grant-requests'
import { memoryFiles } from '@tests/fakes/memory-files'
import { root } from '../../../workflow/runs/runs-harness'
import { agent, TREE, world } from '../../../checks/check-world'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
const PULL = '0b0e7c0e-6a35-4c55-9c0a-5f0f8f5b8a11'
const FILE = '.minimap/pull-requests/pr-csv/checks/ansehen.yaml'

async function phone(text = 'title: Ansehen\nconfirm: Stimmen die Umlaute?\n') {
  const tree = memoryFiles({ [FILE]: text, '.minimap/checks/lint.yaml': 'command: npm run lint\n' })
  const all = await world(tree, 'pr-csv')
  const asks = createInteractiveExecutor({} as never)
  all.execute.mockImplementation((input) => asks.execute(input))
  const kept: Measurement[] = []
  const began = vi.fn(async () => ({ value: null }))
  const here = { folders: [root, TREE] }
  const overview = checkOverview({
    files: tree,
    pulls: {
      named: async (_files, folder, id) =>
        folder === TREE && id === 'pr-csv' ? { id, open: true, branch: 'csv', base: 'main' } : undefined
    },
    foldersOf: () => here.folders,
    measurements: { read: async () => ({ runs: kept, origins: [] }) },
    asking: () => askWorkflows((operation, input) => all.gate.answer({ operation, caller: agent, input }) as never)
  })
  const handlers = checkDeviceHandlers({
    services: all.app.services as never,
    projectChecks: () => ({ overview, began }) as never
  })
  const recordOf = async (project: string, id: string) => (project === PROJECT && id === PULL ? 'pr-csv' : undefined)
  const call = async (operation: keyof typeof handlers, input: object = {}) => {
    const answer = await handlers[operation].run({
      ...{ caller: { kind: 'device', id: 'A' }, scope: { environment: root } },
      input: { project: PROJECT, pull: PULL, ...input },
      signal: new AbortController().signal,
      device: { recheck: () => undefined, current: () => true, targets: { pulls: { recordOf } } }
    } as never)
    return ('value' in answer ? answer.value : answer) as Record<string, unknown>
  }
  const list = async () => (await call('remote.checks'))['checks'] as RemoteCheck[]
  const one = async () => (await list())[0]!
  const order = async (kind: string, more: object = {}) =>
    call('remote.order-check', { name: 'ansehen', version: (await one()).workflow.version, order: kind, ...more })
  async function approve() {
    const { seen } = (await call('remote.check-content', { name: 'ansehen' })) as unknown as GrantRequest
    return order('approve', { seen })
  }
  return { ...all, tree, call, list, one, order, approve, kept, began, here }
}

it('nennt nur die eigenen Checks; einen fremden Pull Request oder einen ohne Ordner gibt es nicht', async () => {
  const { list, call, here } = await phone()
  expect(await list()).toMatchObject([
    { name: 'ansehen', confirm: 'Stimmen die Umlaute?', approval: 'missing', automatic: 'off', events: [] }
  ])
  expect(await call('remote.checks', { pull: PROJECT })).toEqual({ reason: 'gone' })
  here.folders = [root]
  expect(await call('remote.checks')).toEqual({ reason: 'gone' })
})

it('freigeben, starten und beurteilen geht ganz am Handy, und der Lauf arbeitet im Ordner des Branches', async () => {
  const { approve, order, one, runs, began } = await phone()
  expect(await order('run')).toEqual({ reason: 'denied' })
  expect(await approve()).toEqual({})
  expect(await one()).toMatchObject({ approval: 'granted' })
  expect(await order('run')).toEqual({})
  const { runId: run, worktree } = runs().at(-1)!
  expect(worktree).toBe(TREE)
  expect(began).toHaveBeenCalledExactlyOnceWith({ environment: root, run, worktree: TREE })
  await vi.waitFor(async () => expect((await one()).asks).toEqual([{ run }]))
  expect(await order('judge', { verdict: { run, passed: true } })).toEqual({})
  await vi.waitFor(() => expect(runs().at(-1)!.checkpoints.at(-1)!.state.status).toBe('completed'))
  expect((await one()).asks).toEqual([])
})

it('geändert braucht er eine neue Freigabe', async () => {
  const { approve, order, one, tree } = await phone()
  await approve()
  await tree.writeText(TREE, entryPath(FILE), 'title: Ansehen\nconfirm: Stimmt die Reihenfolge?\n', 'any')
  expect(await one()).toMatchObject({ approval: 'missing' })
  expect(await order('run')).toEqual({ reason: 'denied' })
})

it('Läufe desselben Checks in einem anderen Ordner zählen nicht und lassen sich hier nicht beurteilen', async () => {
  const { approve, one, order, human, runs, kept } = await phone()
  await approve()
  const { workflow } = await one()
  expect(await human('workflows.start', { ...workflow, values: {} })).toHaveProperty('runId')
  const { runId: run } = runs().at(-1)!
  const ended = { check: 'ansehen', startedAt: 1, durationMs: 5, waitedMs: 0, state: 'passed' } as const
  kept.push({ ...ended, run: 'fremd', worktree: '/anderswo' }, { ...ended, run: 'eigen', worktree: TREE })
  expect(await one()).toMatchObject({ asks: [], runs: [{ run: 'eigen' }] })
  expect(await order('judge', { verdict: { run, passed: true } })).toEqual({ reason: 'changed' })
})
