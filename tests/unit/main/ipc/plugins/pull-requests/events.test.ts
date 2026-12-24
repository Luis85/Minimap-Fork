/**
 * `pull-requests.*` über den Schalter der Liste (workflows/71): Eine Aktivierung in der Ablage weckt das Lesen, der
 * Vergleich meldet in den Sink, „Synchronisieren“ geht denselben Weg.
 */
import { describe, expect, it, vi } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { createPluginContributions } from '@src/main/ipc/plugins/contributions'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { switchMainPlugins } from '@src/main/ipc/plugins/switch'
import type { PullsReply } from '@src/main/ports/pull-request-watch'
import { localEvents } from '@src/main/page/local-events'
import { createSettings } from '@src/main/settings'
import { createActivations } from '@src/main/workflows/triggers/storage'
import { absolutePath } from '@src/shared/brands'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { expectEvent, recordingEvents } from '@tests/fakes/event-sink'
import { fakeGit } from '@tests/fakes/git'
import { fakeGitHubClaims } from '@tests/fakes/github-claims'
import { memoryFiles } from '@tests/fakes/memory-files'
import { labels, pull, pullsRead } from '@tests/fakes/watched-pulls'
import { routeHarness } from '@tests/support/route-harness'

const root = absolutePath('/projects/demo')
const settled = () => new Promise<void>((done) => setImmediate(done))

function setUp() {
  const { appData } = memoryAppData()
  const log = { error: vi.fn(), info: vi.fn() }
  const events = recordingEvents()
  const local = localEvents(vi.fn())
  const workflows = jsonWorkflows(appData)
  const world: { reply: PullsReply } = { reply: pullsRead([pull(1)]) }
  const [page, other] = [fakePage(1), fakePage(2)]
  const watched = vi.fn(async () => world.reply)
  const github = fakeGitHubClaims()
  const remote = github.remote()
  const settings = createSettings({ store: jsonSettings(fakeAppData()), broadcast: vi.fn(), log })
  const parts = {
    settings,
    git: fakeGit(),
    files: memoryFiles({}),
    prProfile: jsonPullRequests(appData),
    workflows,
    workContexts: { projectId: async () => ({ value: 'project' }) },
    machine: { identity: () => ({ machineId: 'id-1', label: 'Büro' }) },
    ports: {
      pullRequestGit: {
        watched,
        claims: async () => ({ value: remote }),
        sync: async () => ({ value: { items: [], login: 'kim' } })
      }
    },
    autopilot: { touch: vi.fn() },
    registry: {
      environmentOf: () => ({ path: root, name: 'demo' }),
      environmentPages: () => [
        { page, environment: { path: root, name: 'demo' } },
        { page: other, environment: { path: absolutePath('/projects/other'), name: 'other' } }
      ]
    }
  }
  const contributions = createPluginContributions(log)
  const feed = { on: local.on, since: async () => ({ events: [], more: false }) }
  const route = routeHarness((router) =>
    switchMainPlugins([pullRequestsMain], router, parts as never, log, { settings, events, contributions, feed })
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
  return { github, page, other, events, world, watched, route, contributions, activations, activate, settings }
}

describe('Ereignisse der Pull Requests (workflows/71)', () => {
  it('liest ohne aktiven Autopiloten nicht, mit einem gleich, und hört mit ihm auf', async () => {
    const { contributions, watched, activate, activations, route } = setUp()
    contributions.environmentOpened(root)
    await settled()
    expect(watched).not.toHaveBeenCalled()
    const off = { value: { on: false, at: null } }
    expect(await route.call(pullRequests.watchState, undefined, fakePage(1))).toEqual(off)
    expect(activate()).toBe(true)
    await settled()
    expect(watched).toHaveBeenCalledTimes(1)
    expect(await route.call(pullRequests.watchState, undefined, fakePage(1))).toMatchObject({ value: { on: true } })
    activations.remove('review.bpmn')
    expect(await route.call(pullRequests.readNow, undefined, fakePage(1))).toEqual(off)
    expect(watched).toHaveBeenCalledTimes(1)
  })

  it('liest nach einer kürzeren Einstellung ohne Neustart früher (workflows/86)', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    try {
      const { contributions, watched, activate, settings } = setUp()
      contributions.environmentOpened(root)
      activate()
      await settled()
      await vi.advanceTimersByTimeAsync(2 * 60_000)
      expect(watched).toHaveBeenCalledTimes(1)
      settings.set('pullRequestsInterval', 3)
      await vi.advanceTimersByTimeAsync(59_000)
      expect(watched).toHaveBeenCalledTimes(1)
      await vi.advanceTimersByTimeAsync(2_000)
      await settled()
      expect(watched).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('räumt den eigenen alten Anspruch auf, solange ein Autopilot zuhört, sonst schreibt es nichts (workflows/85)', async () => {
    for (const leaves of [false, true]) {
      const { contributions, github, activate, activations } = setUp()
      github.claim(1, { machineId: 'id-1', machine: 'Büro' })
      github.close(1, 0)
      // Er geht aus, während das Aufräumen schon fragt, was weg kann.
      github.world.before = async ({ path }) => {
        if (leaves && path.startsWith('git/matching-refs/')) activations.remove('review.bpmn')
      }
      contributions.environmentOpened(root)
      activate()
      const calls = () => github.writes()
      if (leaves) await vi.waitFor(() => expect(github.calls.length).toBeGreaterThan(0))
      else await vi.waitFor(() => expect(calls()).toHaveLength(1))
      await settled()
      expect(calls()).toEqual(leaves ? [] : ['DELETE git/refs/minimap/claims/pr-1'])
    }
  })

  it('bietet dem Kern den gelesenen Stand für die Bedingungen eines Schritts (workflows/73)', async () => {
    const { contributions, activate } = setUp()
    contributions.environmentOpened(root)
    activate()
    await settled()
    const facts = contributions.pullRequestFacts()
    expect(facts?.latest(root)).toMatchObject({ pulls: [{ number: 1 }] })
    expect(await facts?.read(absolutePath('/projects/other'))).toBe(false)
  })

  it('sagt den Fenstern der Umgebung jeden neuen Stand des Lesens, anderen nicht (workflows/76)', async () => {
    const { contributions, world, activate, route, page, other } = setUp()
    contributions.environmentOpened(root)
    activate()
    await settled()
    world.reply = { reason: 'signed-out' }
    await route.call(pullRequests.readNow, undefined, page)
    const sent = page.send.mock.calls.filter(([channel]) => channel === 'pull-requests.watch-changed')
    expect(sent.map(([, state]) => state)).toEqual([
      { on: true, at: null },
      { on: true, at: expect.any(Number) },
      { on: true, at: expect.any(Number), reason: 'signed-out' }
    ])
    expect(other.send).not.toHaveBeenCalled()
  })

  it('meldet jede Art von Änderung mit ihrer Nutzlast, einen Fork nie', async () => {
    const { contributions, world, events, activate, route } = setUp()
    contributions.environmentOpened(root)
    activate()
    await settled()
    const reviews = [{ id: 'r1', verdict: 'changes' as const, commit: null }]
    const ready = { draft: false, labels: labels('ready-for-dev'), checks: 'passed' as const, reviews }
    world.reply = pullsRead([pull(1, { open: false, merged: true }), pull(2, ready), pull(3, { ...ready, fork: true })])
    await route.call(pullRequests.readNow, undefined, fakePage(1))
    const ids = { environment: root, number: '2', branch: 'feature/2', base: 'main', commit: 'a'.repeat(40) }
    expectEvent(events, 'pull-requests.merged', { number: '1' })
    expectEvent(events, 'pull-requests.opened', ids)
    expectEvent(events, 'pull-requests.ready-for-review', ids)
    expectEvent(events, 'pull-requests.label-added', { ...ids, label: 'ready-for-dev' })
    expectEvent(events, 'pull-requests.checks-finished', { ...ids, result: 'passed' })
    expectEvent(events, 'pull-requests.review-submitted', { ...ids, verdict: 'changes' })
    expect(events.names().filter((name) => name.startsWith('pull-requests.'))).toHaveLength(6)
  })

  it('eine Synchronisierung von Hand meldet die Änderung, der nächste Durchgang nicht noch einmal', async () => {
    const { contributions, world, events, activate, route, watched } = setUp()
    contributions.environmentOpened(root)
    activate()
    await settled()
    world.reply = pullsRead([pull(1, { draft: false })])
    const listed = await route.call(pullRequests.list, undefined, fakePage(1))
    if ('reason' in listed) throw new Error(listed.reason)
    const { revision } = listed.value
    const synced = await route.call(pullRequests.change, { revision, action: { kind: 'sync' } }, fakePage(1))
    expect(synced).toHaveProperty('value')
    await settled()
    expect(watched).toHaveBeenCalledTimes(2)
    expectEvent(events, 'pull-requests.ready-for-review', { number: '1' })
    await route.call(pullRequests.readNow, undefined, fakePage(1))
    expect(expectEvent(events, 'pull-requests.ready-for-review', { number: '1' })).toHaveLength(1)
  })
})
