/** Der Haupt-Teil der Pull Requests am Schalter der Liste, mit Ablage und GitHub im Speicher, für seine Tests. */
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import type { PullsReply } from '@src/main/ports/pull-request-watch'
import { localEvents } from '@src/main/page/local-events'
import { createSettings } from '@src/main/settings'
import { createActivations } from '@src/main/workflows/triggers/storage'
import { absolutePath } from '@src/shared/brands'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import type { PullRequest } from '@src/shared/pull-requests'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakePage } from '@tests/fakes/connection'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeGit } from '@tests/fakes/git'
import { fakeGitHubClaims } from '@tests/fakes/github-claims'
import { memoryFiles } from '@tests/fakes/memory-files'
import { pull, pullsRead } from '@tests/fakes/watched-pulls'
import { contributedGate } from '@tests/support/contributed-gate'
import { routeHarness } from '@tests/support/route-harness'

export const root = absolutePath('/projects/demo')
export const otherRoot = absolutePath('/projects/other')
export const settled = () => new Promise<void>((done) => setImmediate(done))

/** `listed`: was der Abgleich holt; `files`: die Datensätze im Ordner; `branch`: was dort ausgecheckt ist. */
export function setUp(listed: PullRequest[] = [], files: Record<string, string> = {}, branch?: string) {
  const git = fakeGit()
  if (branch !== undefined) {
    const value = `worktree ${root}\nHEAD ${'a'.repeat(40)}\nbranch refs/heads/${branch}\n\n`
    git.workflow.listWorktrees = async () => ({ value })
    git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'k', busy: false }] })
  }
  const { appData } = memoryAppData()
  const log = { error: vi.fn(), info: vi.fn() }
  /** Die benannten Vorgänge, wie die Aufzeichnung der Leistung sie bekäme. */
  const names: string[] = []
  const during = <T>(name: string, run: () => T): T => (names.push(name), run())
  const events = recordingEvents()
  const local = localEvents(vi.fn())
  const workflows = jsonWorkflows(appData)
  const chatWakes = jsonChatWakes(appData)
  const world: { reply: PullsReply } = { reply: pullsRead([pull(1)]) }
  const [page, other] = [fakePage(1), fakePage(2)]
  const watched = vi.fn<PullRequestGit['watched']>(async () => world.reply)
  const fastlane = vi.fn<PullRequestGit['fastlane']>(async () => ({ value: true }))
  const touch = vi.fn()
  const github = fakeGitHubClaims()
  const remote = github.remote()
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  /** Git und GitHub; ein Test ersetzt, was er braucht. */
  const pullRequestGit: Partial<PullRequestGit> = {
    watched,
    fastlane,
    claims: async () => ({ value: remote }),
    sync: async () => ({ value: { items: listed, login: 'kim' } })
  }
  const { operations, gate, agentGate, stand, follow } = contributedGate(pullRequestOperations)
  const parts = {
    agentGate,
    settings,
    log: { ...log, during },
    git,
    files: memoryFiles(files),
    watcher: fakeFileWatcher(),
    boardConfig: { read: (_root: string, defaults: unknown) => ({ value: defaults }) },
    prProfile: jsonPullRequests(appData),
    workflows,
    chatWakes,
    workContexts: { projectId: async () => ({ value: 'project' }) },
    machine: { identity: () => ({ machineId: 'id-1', label: 'Büro' }) },
    ports: {
      pullRequestGit
    },
    autopilot: { touch },
    scopes: createConnectionScopes(vi.fn()),
    opener: { openEnvironments: () => [root, absolutePath('/projects/other')] },
    registry: {
      environmentOf: ({ id }: { id: string }) =>
        id === other.id ? { path: otherRoot, name: 'other' } : { path: root, name: 'demo' },
      environmentPages: () => [
        { page, environment: { path: root, name: 'demo' } },
        { page: other, environment: { path: otherRoot, name: 'other' } }
      ]
    }
  }
  const contributions = createPluginContributions(log)
  const feed = { on: local.on, since: async () => ({ events: [], more: false }) }
  const route = routeHarness((router) =>
    switchMainPlugins([pullRequestsMain], router, parts as never, log, {
      ...{ settings, events, contributions, feed, operations }
    })
  )
  const activations = createActivations(workflows, root, {
    publish(name, payload) {
      events.publish(name, payload)
      const last = events.events.at(-1)
      if (last) local.deliver(last)
    }
  })
  const base = { id: 'review', version: '1', file: 'review.bpmn', environment: root, keys: [], nonce: 'n', stamp: '' }
  const activate = () =>
    activations.register(
      {
        ...base,
        actor: activations.identify()?.actor ?? '',
        trigger: { kind: 'event', event: 'pull-requests.label-added' },
        completed: [],
        next: 0,
        missed: 0,
        status: 'active'
      },
      []
    )
  return {
    gate,
    names,
    pullRequestGit,
    /** Stand und Strom für das Fenster eines Ordners; ohne Angabe der eigene. */
    stand: (operation: string, environment = root) => stand(operation, environment),
    follow: (operation: string, environment = root) => follow(operation, environment),
    github,
    fastlane,
    touch,
    page,
    other,
    events,
    world,
    watched,
    route,
    contributions,
    activations,
    activate,
    chatWakes,
    settings
  }
}
