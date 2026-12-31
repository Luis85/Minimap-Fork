/** Der Aufbau für die Fähigkeiten der Erweiterung Pull Requests: ein Projekt mit drei Datensätzen, GitHub nachgestellt. */
import { vi } from 'vitest'
import { createCapabilities } from '@src/main/ipc/plugins/capabilities'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { PullRequest } from '@src/shared/pull-requests'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { startSwitched } from '@tests/support/switched-plugins'

export const root = absolutePath('/shop')
export const ticket = '.scratch/export/issues/04-csv.md'

/** `more`: weitere Datensätze, Inhalt je Datei. */
export function setup(platform: PullRequest['platform'] = null, more: Record<string, string> = {}) {
  const record = newRecord('pr-csv', {
    title: 'CSV-Export',
    description: 'Exportiert Listen.',
    branch: 'csv',
    base: 'main',
    tickets: [ticket],
    contextId: 'a'
  })
  const pr = { ...record, platform }
  const without = { ...record, id: 'pr-ohne', branch: 'ohne' }
  const done = { ...record, id: 'pr-alt', branch: 'alt', merged: true }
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
      '.minimap/pull-requests/pr-ohne.md': writeRecord(without),
      '.minimap/pull-requests/pr-alt.md': writeRecord(done),
      ...more,
      [ticket]: '# 04: CSV schreiben\n\n**Status:** resolved\n'
    }),
    watcher: fakeFileWatcher(),
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    chatWakes: jsonChatWakes(appData),
    workContexts: { projectId: async () => ({ value: 'projekt' }) },
    board: {},
    boardConfig: { read: (_root: string, defaults: unknown) => ({ value: defaults }) },
    ports: { pullRequestGit: remote },
    autopilot: { touch: vi.fn() },
    settings: { get: () => 5, onSet: () => () => {} },
    registry: { environmentOf: () => null },
    ...{ opener: { openEnvironments: () => [] }, agentGate: {}, scopes: {} }
  }
  const capabilities = createCapabilities(() => ['pull-requests'])
  let running = new Map() as ReturnType<typeof startSwitched>
  routeHarness((router) => {
    running = startSwitched([pullRequestsMain], router, core as never, { error: vi.fn() }, { capabilities })
  })
  return {
    remote,
    core,
    git,
    view: () => capabilities.get('pull-request-view'),
    sessions: () => capabilities.get('pull-request-sessions'),
    handover: () => capabilities.get('pull-request-handover'),
    off: () => running.get('pull-requests')!.dispose()
  }
}
