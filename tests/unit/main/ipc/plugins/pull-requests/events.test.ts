/**
 * `pull-requests.*` über den Schalter der Liste (workflows/71): Eine Aktivierung in der Ablage weckt das Lesen, der
 * Vergleich meldet in den Sink, „Synchronisieren“ geht denselben Weg.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { branchName } from '@src/shared/git/checkout-ids'
import { fakePage } from '@tests/fakes/connection'
import { expectEvent } from '@tests/fakes/event-sink'
import { commitOf, labels, pull, pullsRead } from '@tests/fakes/watched-pulls'
import { otherRoot, root, settled, setUp } from './plugin-harness'

describe('Ereignisse der Pull Requests (workflows/71)', () => {
  it('liest ohne aktiven Autopiloten nicht, mit einem gleich, und hört mit ihm auf', async () => {
    const { contributions, watched, activate, activations, route, stand } = setUp()
    contributions.environmentOpened(root)
    await settled()
    expect(watched).not.toHaveBeenCalled()
    const off = { on: false, at: null }
    expect(await stand('pull-requests.watch-state')).toEqual(off)
    expect(activate()).toBe(true)
    await settled()
    expect(watched).toHaveBeenCalledTimes(1)
    expect(await stand('pull-requests.watch-state')).toMatchObject({ on: true })
    activations.remove('review.bpmn')
    expect(await route.call(pullRequests.readNow, undefined, fakePage(1))).toEqual({ value: off })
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

  it('liest GitHub, solange ein Chat der Umgebung ein Ereignis der Pull Requests abonniert hat (remote-control/138)', async () => {
    const { contributions, chatWakes, watched } = setUp()
    contributions.environmentOpened(root)
    await settled()
    const subscribe = (event: string, environment = root, until = Date.now() + 60_000) => {
      const one = { id: 'x', to: { event }, once: false, since: 0, until }
      chatWakes.save('chat', { events: { environment, allowed: true, items: [one], news: [], woken: [] } })
      return settled()
    }
    await subscribe('ticket.moved')
    await subscribe('pull-requests.merged', absolutePath('/projects/other'))
    await subscribe('pull-requests.merged', root, 1)
    expect(watched).not.toHaveBeenCalled()
    await subscribe('pull-requests.checks-finished')
    expect(watched).toHaveBeenCalledOnce()
  })

  it('liest nur die Branches, auf die ein Chat der Umgebung hört, und meldet neue Commits (remote-control/236)', async () => {
    const { contributions, chatWakes, watched, world, events, route, page } = setUp()
    contributions.environmentOpened(root)
    const to = (branch: string) => ({ event: 'pull-requests.branch-pushed', where: { branch } })
    const items = ['main', 'main', 'kein name'].map((branch, at) => ({
      ...{ id: String(at), to: to(branch), once: false, since: 0, until: Date.now() + 60_000 }
    }))
    const main = v.parse(branchName, 'main')
    const reply = (commit: string) => ({
      value: { ...pullsRead([]).value, branches: [{ branch: main, commit: commitOf(commit), commits: 2 }] }
    })
    world.reply = reply('a')
    chatWakes.save('chat', { events: { environment: root, allowed: true, items, news: [], woken: [] } })
    await settled()
    expect(watched).toHaveBeenLastCalledWith(root, undefined, [{ branch: 'main', commit: undefined }])
    world.reply = reply('b')
    await route.call(pullRequests.readNow, undefined, page)
    const moved = events.events.filter(({ name }) => name === 'pull-requests.branch-pushed')
    expect(moved.map(({ payload }) => payload)).toEqual([
      { environment: root, branch: 'main', change: 'pushed', from: commitOf('a'), to: commitOf('b'), commits: '2' }
    ])
  })

  it('fragt GitHub nur für Verknüpfungen, die ein Abo gerade hört (remote-control/239)', async () => {
    const { contributions, chatWakes, watched } = setUp()
    contributions.environmentOpened(root)
    const save = (...branches: string[]) => {
      const heard = branches.map((id) => ({
        ...{ kind: 'branch' as const, id, since: 0 },
        events: [{ event: 'pull-requests.branch-pushed', where: { branch: id } }]
      }))
      const to = { links: 'all' as const, heard, over: [] }
      const items = [{ id: 'x', to, once: false, since: 0, until: Date.now() + 60_000 }]
      chatWakes.save('chat', { events: { environment: root, allowed: true, items, news: [], woken: [] } })
      return settled()
    }
    await save()
    expect(watched).not.toHaveBeenCalled()
    await save('main')
    expect(watched).toHaveBeenLastCalledWith(root, undefined, [{ branch: 'main', commit: undefined }])
  })

  it('sagt den Fenstern der Umgebung jeden neuen Stand des Lesens, anderen nicht (workflows/76)', async () => {
    const { contributions, world, activate, route, page, follow } = setUp()
    const opened = contributions.environmentOpened(root)
    const state = await follow('pull-requests.watch-state')
    const elsewhere = await follow('pull-requests.watch-state', otherRoot)
    expect(await state.next()).toMatchObject({ snapshot: { on: false, at: null } })
    activate()
    await vi.waitFor(() =>
      expect(state.elements.at(-1)).toMatchObject({ change: { on: true, at: expect.any(Number) } })
    )
    world.reply = { reason: 'signed-out' }
    await route.call(pullRequests.readNow, undefined, page)
    const refused = { change: { on: true, at: expect.any(Number), reason: 'signed-out' } }
    await vi.waitFor(() => expect(state.elements.at(-1)).toMatchObject(refused))
    expect(elsewhere.elements).toMatchObject([{ snapshot: { on: false, at: null } }])
    // Schließt der Ordner, endet sein Strom mit einem Grund statt still offen zu bleiben.
    opened.dispose()
    await vi.waitFor(() => expect(state.elements.at(-1)).toEqual({ reason: 'environment-not-open' }))
    await Promise.all([state.stop(), elsewhere.stop()])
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

  it('meldet Rückschritte: zurück zum Entwurf, Label entfernt, erste rote Prüfung, geschlossen (remote-control/236)', async () => {
    const { contributions, world, events, activate, route } = setUp()
    contributions.environmentOpened(root)
    world.reply = pullsRead([pull(1), pull(2, { draft: false, labels: labels('fastlane'), checks: 'running' })])
    activate()
    await settled()
    world.reply = pullsRead([pull(1, { open: false }), pull(2, { checks: 'running', failing: true })])
    await route.call(pullRequests.readNow, undefined, fakePage(1))
    const ids = { environment: root, number: '2', branch: 'feature/2', base: 'main', commit: 'a'.repeat(40) }
    expectEvent(events, 'pull-requests.closed', { number: '1' })
    expectEvent(events, 'pull-requests.converted-to-draft', ids)
    expectEvent(events, 'pull-requests.label-removed', { ...ids, label: 'fastlane' })
    expectEvent(events, 'pull-requests.check-failed', ids)
    expect(events.names().filter((name) => name.startsWith('pull-requests.'))).toHaveLength(4)
  })

  it('meldet Kommentar, angefragtes Review und Konflikt ohne Text und Namen (remote-control/236)', async () => {
    const { contributions, world, events, activate, route, watched } = setUp()
    contributions.environmentOpened(root)
    world.reply = pullsRead([pull(1, { conflict: false, comments: [{ id: 'alt', at: 1 }] })])
    activate()
    await settled()
    const comments = [{ id: 'neu', at: 2, writer: true }]
    world.reply = pullsRead([pull(1, { conflict: true, comments, reviewRequests: [{ id: 'r', at: 2 }] })])
    await route.call(pullRequests.readNow, undefined, fakePage(1))
    expect(watched.mock.lastCall?.[1]).toMatchObject({ comments: new Set(['alt']) })
    const ids = { environment: root, number: '1', branch: 'feature/1', base: 'main', commit: 'a'.repeat(40) }
    const [asked, comment, conflict] = events.events.filter(({ name }) => name.startsWith('pull-requests.'))
    expect(asked).toMatchObject({ name: 'pull-requests.review-requested' })
    expect(asked?.payload).toEqual(ids)
    expect(comment?.payload).toEqual({ ...ids, author: 'writer' })
    expect(conflict?.payload).toEqual({ ...ids, conflict: 'arisen' })
  })

  it('eine Synchronisierung von Hand meldet die Änderung, der nächste Durchgang nicht noch einmal', async () => {
    const { contributions, world, events, activate, route, watched } = setUp()
    contributions.environmentOpened(root)
    activate()
    await settled()
    world.reply = pullsRead([pull(1, { draft: false })])
    const synced = await route.call(pullRequests.sync, undefined, fakePage(1))
    expect(synced).toHaveProperty('value')
    await settled()
    expect(watched).toHaveBeenCalledTimes(2)
    expectEvent(events, 'pull-requests.ready-for-review', { number: '1' })
    await route.call(pullRequests.readNow, undefined, fakePage(1))
    expect(expectEvent(events, 'pull-requests.ready-for-review', { number: '1' })).toHaveLength(1)
  })
})
