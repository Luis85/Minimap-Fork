/** Ein Agent abonniert neue Commits in einem Branch (remote-control/236): die Pflichtangabe, die Weckung und ihr Ende. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chatSubscribe } from '@src/shared/agent-api/operations/wake-your-own-chat'
import { root } from './computer'
import { pull, wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const BRANCH = 'pull-requests.branch-pushed'
const COMMIT = 'pull-requests.commit-pushed'
const HEAD = 'git.head-moved'
const [old, next, later] = ['a', 'b', 'c'].map((char) => char.repeat(40)) as [string, string, string]
const onMain = { event: BRANCH, where: { branch: 'main' } }
const pushed = { environment: root, branch: 'main', change: 'pushed', from: old, to: next, commits: '3' }

describe('Pflichtangabe', () => {
  it.each([
    [BRANCH, undefined, 'needs-branch'],
    [BRANCH, { branch: '' }, 'needs-branch'],
    [BRANCH, { branch: { prefix: 'ma' } }, 'needs-branch'],
    [BRANCH, { change: 'pushed' }, 'needs-branch'],
    [HEAD, undefined, 'needs-branch-or-checkout'],
    [HEAD, { branch: { prefix: '' } }, 'needs-branch-or-checkout'],
    [COMMIT, undefined, 'needs-number-or-branch'],
    [COMMIT, { base: 'main' }, 'needs-number-or-branch']
  ])('%s mit %j: legt nichts an und nennt, was fehlt', async (event, where, reason) => {
    const { subscribe, asked, wakes, mine } = await wokenChat()
    expect(await subscribe({ event, where })).toEqual({ reason })
    expect(asked()).toEqual([])
    expect(wakes.of(mine.session)).toBeUndefined()
    expect(chatSubscribe.description).toContain(reason)
  })

  it.each([
    [HEAD, { checkout: '' }],
    [HEAD, { branch: 'main' }],
    [COMMIT, { number: '372' }],
    [COMMIT, { branch: 'feature/x' }]
  ])('%s genügt %j', async (event, where) => {
    const { subscribed } = await wokenChat()
    expect(await subscribed({ event, where })).toHaveLength(1)
  })

  it('zeigt dem Menschen den Branch', async () => {
    const { subscribe, asked, decide } = await wokenChat()
    const done = subscribe(onMain)
    await vi.waitFor(() =>
      expect(asked()).toMatchObject([{ subject: 'Diesen Chat wecken, wenn der Branch „main“ neue Commits bekommt?' }])
    )
    await decide('approve')
    expect(await done).toHaveProperty('value')
  })

  it('lässt ein älteres Abo ohne Filter bis zu seinem Ende gelten', async () => {
    const { subscribed, wakes, mine, publish, finish, pass, prompts } = await wokenChat()
    await subscribed({ event: 'pull-requests.merged' })
    const { events } = wakes.of(mine.session)!
    const [item] = events!.items
    wakes.save(mine.session, { events: { ...events!, items: [{ ...item!, to: { event: COMMIT } }] } })
    await finish()
    publish(COMMIT, pull)
    await pass()
    expect(prompts()).toHaveLength(1)
  })
})

describe('Weckung', () => {
  it('nennt Branch, Commits und ihre Zahl, und einen anderen Branch nie', async () => {
    const { subscribed, publish, finish, pass, prompts } = await wokenChat()
    await subscribed(onMain)
    await finish()
    publish(BRANCH, { ...pushed, branch: 'andere' })
    await pass()
    expect(prompts()).toEqual([])
    publish(BRANCH, pushed)
    await pass()
    expect(prompts()[0]?.split('\n').slice(1)).toEqual([
      `- ${BRANCH}: branch (von außen) "main", change "pushed", from "${old}", to "${next}", commits "3"`
    ])
  })

  it('nennt einen überschriebenen Verlauf als solchen', async () => {
    const { subscribed, publish, finish, pass, prompts } = await wokenChat()
    await subscribed(onMain)
    await finish()
    publish(BRANCH, { ...pushed, change: 'rewritten' })
    await pass()
    expect(prompts()[0]).toContain('change "rewritten"')
  })

  it('beendet das Abo mit Grund, wenn es den Branch nicht mehr gibt', async () => {
    const { subscribed, publish, finish, pass, prompts, view } = await wokenChat()
    await subscribed(onMain, { event: BRANCH, where: { branch: 'andere' } })
    await finish()
    publish(BRANCH, { environment: root, branch: 'main', change: 'deleted', from: old })
    await pass()
    expect(prompts()[0]).toContain('dein Abo darauf ist beendet')
    expect((await view())?.items).toMatchObject([{ where: { branch: 'andere' } }])
  })

  it('meldet dieselben Commits einmal, auch wenn drei Abos zutreffen, und spätere wieder', async () => {
    const { subscribed, publish, finish, pass, prompts } = await wokenChat()
    const where = { branch: 'feature/x' }
    await subscribed({ event: HEAD, where }, { event: COMMIT, where }, { event: BRANCH, where })
    await finish()
    const all = (to: string) => {
      publish(HEAD, { environment: root, checkout: '', branch: where.branch, from: old, to })
      publish(COMMIT, { ...pull, commit: to })
      publish(BRANCH, { ...pushed, ...where, to })
    }
    all(next)
    await pass()
    expect(prompts()).toHaveLength(1)
    expect(prompts()[0]?.split('\n')).toHaveLength(2)
    await finish()
    publish(BRANCH, { ...pushed, ...where, to: next })
    all(later)
    await pass(200_000)
    expect(prompts()).toHaveLength(2)
    expect(prompts()[1]).toContain(`to "${later}"`)
  })
})

describe('Eigenes', () => {
  it('weckt nicht durch den eigenen Push, wohl aber durch den nächsten fremden', async () => {
    const { subscribed, publish, tool, finish, pass, prompts } = await wokenChat({ branchOf: async () => 'main' })
    await subscribed(onMain)
    tool({ actionId: 'a', action: 'command', target: 'git push', status: 'completed' })
    await vi.advanceTimersByTimeAsync(10_000)
    publish(BRANCH, pushed)
    await finish()
    expect(prompts()).toEqual([])
    publish(BRANCH, { ...pushed, from: next, to: later })
    await pass()
    expect(prompts()).toHaveLength(1)
  })

  it.each([
    ['gh pr merge 372 --squash', 'pull-requests.merged', 'main'],
    ['gh pr merge 372 --delete-branch', 'pull-requests.merged', 'feature/x'],
    ['gh pr update-branch 372', COMMIT, 'feature/x']
  ])('weckt nach %s nicht durch die Bewegung von %3$s', async (target, event, branch) => {
    const { subscribed, publish, tool, finish, prompts } = await wokenChat()
    await subscribed({ event: BRANCH, where: { branch } })
    tool({ actionId: 'a', action: 'command', target, status: 'completed' })
    publish(event, pull)
    publish(BRANCH, { ...pushed, branch, to: later })
    await finish()
    expect(prompts()).toEqual([])
  })
})
