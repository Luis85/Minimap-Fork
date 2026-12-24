// Die Fähigkeit `pull-request-view` der Erweiterung Pull Requests (remote-control/12): Liste ohne Netz, Einzelheiten
// erst auf Nachfrage, nichts davon nach dem Abschalten.
import { expect, it, vi } from 'vitest'
import { createCapabilities } from '@src/main/ipc/plugins/capabilities'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { startSwitched } from '@tests/support/switched-plugins'

const root = absolutePath('/shop')
const ticket = '.scratch/export/issues/04-csv.md'

function setup() {
  const pr = newRecord('pr-csv', {
    title: 'CSV-Export',
    description: 'Exportiert Listen.',
    branch: 'csv',
    base: 'main',
    tickets: [ticket],
    contextId: 'a'
  })
  const done = { ...pr, id: 'pr-alt', branch: 'alt', merged: true }
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: 'worktree /shop\nHEAD ' + 'a'.repeat(40) + '\nbranch refs/heads/csv\n\n'
  })
  git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'k', busy: false }] })
  const remote = {
    inspect: vi.fn<PullRequestGit['inspect']>(async () => ({ reason: 'offline' })),
    sync: vi.fn<PullRequestGit['sync']>(),
    run: vi.fn<PullRequestGit['run']>(),
    interact: vi.fn<NonNullable<PullRequestGit['interact']>>()
  }
  const { appData } = memoryAppData()
  const core = {
    git,
    files: memoryFiles({
      '.minimap/pull-requests/pr-csv.md': writeRecord(pr),
      '.minimap/pull-requests/pr-alt.md': writeRecord(done),
      [ticket]: '# 04: CSV schreiben\n\n**Status:** resolved\n'
    }),
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    workContexts: { projectId: async () => ({ value: 'projekt' }) },
    board: {},
    boardConfig: { read: (_root: string, defaults: unknown) => ({ value: defaults }) },
    ports: { pullRequestGit: remote },
    autopilot: { touch: vi.fn() },
    registry: { environmentOf: () => null }
  }
  const capabilities = createCapabilities(() => ['pull-requests'])
  let running = new Map() as ReturnType<typeof startSwitched>
  routeHarness((router) => {
    running = startSwitched([pullRequestsMain], router, core as never, { error: vi.fn() }, { capabilities })
  })
  return {
    remote,
    view: () => capabilities.get('pull-request-view'),
    off: () => running.get('pull-requests')!.dispose()
  }
}

it('liest die offenen Pull Requests vom Rechner, ohne GitHub zu fragen', async () => {
  const { view, remote } = setup()
  expect(await view()!.list({ root })).toEqual({
    value: {
      project: 'projekt',
      items: [expect.objectContaining({ id: 'pr-csv', title: 'CSV-Export', updatedAt: expect.any(Number) })],
      syncedAt: null
    }
  })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('zeigt ohne GitHub Beschreibung und Tickets mit Spalte und nennt den Grund', async () => {
  const { view, remote } = setup()
  const read = await view()!.read({ root, id: 'pr-csv' })
  expect(read).toMatchObject({
    value: {
      glance: { id: 'pr-csv' },
      view: {
        description: expect.stringContaining('Exportiert Listen.'),
        tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Geschlossen' }], total: 1 },
        problem: 'offline'
      }
    }
  })
  expect(remote.inspect).toHaveBeenCalledOnce()
  expect(await view()!.read({ root, id: 'fremd' })).toEqual({ reason: 'missing' })
})

it('bietet nach dem Abschalten nichts mehr an', () => {
  const { view, off } = setup()
  expect(view()).toBeDefined()
  off()
  expect(view()).toBeUndefined()
})
