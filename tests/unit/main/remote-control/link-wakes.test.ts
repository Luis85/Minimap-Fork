/** Ein Agent abonniert die Ereignisse seiner Verknüpfungen (remote-control/239). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LINKS_MS } from '@src/main/device-sessions/wakes'
import { APART_MS } from '@src/main/device-sessions/wake-limits'
import type { LinkTarget } from '@src/main/ports/chat-links'
import { memoryLinks } from '@tests/fakes/chat-links'
import { checks, plan, pull, wokenChat } from './woken-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] }))
afterEach(() => void vi.useRealTimers())

const merged = 'pull-requests.merged'
const pushed = 'pull-requests.branch-pushed'
const on372 = { kind: 'pull-request' as const, id: '372' }
const onX = { kind: 'branch' as const, id: 'feature/x' }
const passed = { ...pull, result: 'passed' }
const commit = { environment: pull.environment, branch: 'feature/x', change: 'pushed', to: 'b'.repeat(40) }
const target = (ref: typeof on372 | typeof onX, sessions: string[] = []): LinkTarget => ({
  ...ref,
  title: 'T',
  sessions
})

/** Ein Chat, den der Mensch mit #372 und dessen Agent ihn mit dem Branch verknüpft hat. */
async function linkedChat() {
  const links = memoryLinks([target(on372), target({ ...on372, id: '9' }), target(onX)])
  const chat = await wokenChat({ links })
  const { session } = chat.mine
  links.state.targets = links.state.targets.map((one) => (one.id === '372' ? { ...one, sessions: [session] } : one))
  links.marks.save(session, [{ ...onX, title: 'T' }])
  const relink = (id: string, on: boolean) =>
    (links.state.targets = links.state.targets.map((one) =>
      one.id === id ? { ...one, sessions: on ? [session] : [] } : one
    ))
  const events = () => chat.wakes.of(session)?.events
  return { ...chat, links, session, relink, events }
}

it('weckt ohne Abo nie, auch wenn der Chat wecken darf', async () => {
  const { subscribed, publish, finish, pass, prompts } = await linkedChat()
  await subscribed({ file: plan })
  await finish()
  publish(checks, passed)
  publish(pushed, commit)
  await pass()
  expect(prompts()).toEqual([])
})

it('nennt in der Frage jedes Ziel und was wecken wird', async () => {
  const { subscribe, asked, decide } = await linkedChat()
  const done = subscribe({ links: 'all' })
  await vi.waitFor(() => expect(asked()).toHaveLength(1))
  const [question, ...rows] = asked()[0]!.subject!.split('\n')
  expect(question).toBe('Diesen Chat bei Neuem zu allen Verknüpfungen wecken, auch zu späteren?')
  expect(rows).toHaveLength(2)
  expect(rows[0]).toMatch(/^Pull Request #372: Erste Prüfung gescheitert, Prüfungen beendet, .*Gemergt/)
  expect(rows[1]).toBe('Branch feature/x: Neue Commits in einem Branch, Neuer Commit')
  await decide('approve')
  expect(await done).toHaveProperty('value')
})

it.each([
  ['Pull Request', checks, passed, { ...passed, number: '9' }],
  ['Branch', pushed, commit, { ...commit, branch: 'feature/y' }]
])('%s: weckt für das verknüpfte Ziel, nie für andere oder ein anderes Projekt', async (_kind, name, mine, other) => {
  const { subscribed, publish, finish, pass, prompts } = await linkedChat()
  await subscribed({ links: 'all' })
  await finish()
  publish(name, other)
  publish(name, { ...mine, environment: '/other' })
  await pass()
  expect(prompts()).toEqual([])
  publish(name, mine)
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('hört nur die gewählten Ereignisse, auch neben einem Abo auf alle', async () => {
  const { subscribed, publish, finish, pass, prompts, agent, mine } = await linkedChat()
  await subscribed({ links: 'all' }, { links: { ...on372, id: '#372' }, only: [merged] })
  expect(agent.list(mine)).toMatchObject({
    value: {
      subscriptions: [
        { links: 'all', hears: [onX] },
        { links: on372, only: [merged], hears: [on372] }
      ]
    }
  })
  await finish()
  publish(checks, passed)
  await pass()
  expect(prompts()).toEqual([])
  publish(merged, pull)
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('vergisst Gelöstes sofort, auch was schon eintrat und noch wartet', async () => {
  const { subscribed, publish, finish, pass, prompts, relink, events } = await linkedChat()
  await subscribed({ links: on372 })
  publish(checks, passed)
  expect(events()?.news).toHaveLength(1)
  relink('372', false)
  await finish()
  await pass(APART_MS)
  expect(prompts()).toEqual([])
  expect(events()).toMatchObject({ items: [], news: [] })
})

it('nimmt bei „alle“ eine neue Verknüpfung auf, zeigt sie dem Menschen und meldet nichts von davor', async () => {
  const { subscribed, publish, finish, pass, prompts, relink, view } = await linkedChat()
  await subscribed({ links: 'all' })
  await finish()
  publish(checks, { ...passed, number: '9' })
  relink('9', true)
  await pass(LINKS_MS)
  expect((await view())?.items).toMatchObject([{ links: 'all', hears: [on372, { ...on372, id: '9' }, onX] }])
  expect(prompts()).toEqual([])
  publish(checks, { ...passed, number: '9' })
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('sieht jede Minute nach, ohne unberührte Worktrees neu zu lesen (313)', async () => {
  const { subscribed, finish, pass, links } = await linkedChat()
  await subscribed({ links: 'all' })
  await finish()
  const targets = vi.spyOn(links.places, 'targets')
  await pass(LINKS_MS)
  expect(targets).toHaveBeenCalled()
  expect(targets.mock.calls.map(([, , , options]) => options)).toEqual(
    targets.mock.calls.map(() => ({ follows: true }))
  )
})

it('hört nach dem Merge auf, meldet ihn aber noch und den gelöschten Branch nicht eigens', async () => {
  const { subscribed, publish, finish, pass, prompts, links, events } = await linkedChat()
  await subscribed({ links: 'all' })
  await finish()
  // Der gelesene Stand ist dem Ereignis voraus.
  links.state.targets = links.state.targets.map((one) => (one.id === '372' ? { ...one, state: 'merged' } : one))
  await pass(LINKS_MS)
  publish(merged, pull)
  publish(pushed, { environment: pull.environment, branch: 'feature/x', change: 'deleted' })
  publish(checks, passed)
  await pass()
  expect(prompts()).toHaveLength(1)
  expect(prompts()[0]).toContain('pull-requests.merged')
  expect(prompts()[0]).not.toContain('branch-pushed')
  expect(prompts()[0]).not.toContain('checks-finished')
  expect(events()?.items).toMatchObject([{ to: { links: 'all', heard: [] } }])
})

it('meldet einen Commit einmal, auch wenn mehrere Ereignisse und Abos ihn nennen', async () => {
  const { subscribed, publish, finish, pass, prompts } = await linkedChat()
  await subscribed({ links: 'all' }, { event: 'pull-requests.commit-pushed', where: { number: '372' } })
  await finish()
  publish(pushed, commit)
  publish('pull-requests.commit-pushed', { ...pull, commit: commit.to })
  publish('git.head-moved', {
    environment: pull.environment,
    checkout: '',
    branch: 'feature/x',
    from: 'c'.repeat(40),
    to: commit.to
  })
  await pass()
  await finish()
  await pass(APART_MS)
  expect(prompts()).toHaveLength(1)
  expect(prompts()[0]!.match(/b{40}/g)).toHaveLength(1)
})

it('weckt nicht durch den eigenen Merge', async () => {
  const { subscribed, publish, finish, pass, prompts, tool } = await linkedChat()
  await subscribed({ links: 'all' })
  tool({ action: 'command', target: 'gh pr merge 372 --squash', status: 'completed' })
  publish(merged, pull)
  await finish()
  await pass(APART_MS)
  expect(prompts()).toEqual([])
})

it('zählt „alle“ als ein Abo von zehn', async () => {
  const { subscribed, subscribe, agent, mine } = await linkedChat()
  const nine = Array.from({ length: 9 }, (_, at) => ({ event: checks, where: { number: String(at + 1) } }))
  await subscribed({ links: 'all' }, ...nine)
  expect(agent.list(mine)).toMatchObject({ value: { subscriptions: { length: 10 } } })
  expect(await subscribe({ links: on372 })).toEqual({ reason: 'too-many-subscriptions' })
  expect(await subscribe({ links: 'all', only: [checks] })).toHaveProperty('value')
})

it('behält ein Ziel, solange seine Art nicht zu lesen ist', async () => {
  const { subscribed, publish, finish, pass, prompts, links } = await linkedChat()
  await subscribed({ links: on372 })
  await finish()
  links.state.targets = []
  links.state.unread = ['pull-request']
  await pass(LINKS_MS)
  publish(checks, passed)
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('lehnt ab, was nicht verknüpft ist, nichts meldet oder nicht passt, ohne zu fragen', async () => {
  const { subscribe, asked, links } = await linkedChat()
  expect(await subscribe({ links: { ...on372, id: '9' } })).toEqual({ reason: 'not-linked' })
  expect(await subscribe({ links: 'all', event: checks })).toEqual({ reason: 'unknown-event' })
  expect(await subscribe({ links: onX, only: [checks] })).toEqual({ reason: 'invalid-filter' })
  expect(await subscribe({ event: checks, where: { number: '1' }, only: [checks] })).toEqual({
    reason: 'invalid-filter'
  })
  links.state.targets = links.state.targets.map((one) => (one.id === '372' ? { ...one, state: 'merged' } : one))
  expect(await subscribe({ links: on372 })).toEqual({ reason: 'nothing-to-hear' })
  expect(asked()).toEqual([])
})

const ticket = { kind: 'ticket' as const, id: 'chat/01' }
const tree = { kind: 'worktree' as const, id: '.claude/worktrees/eins' }
const path = '.scratch/chat/issues/01-eins.md'
const { environment } = pull

/** Ein Chat, dessen Agent ihn mit einem Ticket und einem Worktree verknüpft hat. */
async function workingChat() {
  const chat = await linkedChat()
  chat.links.state.targets = [
    { ...ticket, title: 'Eins', at: path, sessions: [chat.session] },
    { ...tree, at: 'eins', sessions: [] }
  ]
  chat.links.marks.save(chat.session, [{ ...tree, title: '' }])
  return chat
}

it.each([
  ['ticket.moved', { ticket: path, from: 'build', to: 'verify' }, { ticket: '.scratch/chat/issues/02-zwei.md' }],
  ['ticket.changed', { ticket: path }, { ticket: '.scratch/chat/issues/02-zwei.md' }],
  ['ticket.review-changed', { ticket: path }, { ticket: undefined }],
  ['git.branch-changed', { checkout: 'eins', from: 'a', to: 'b' }, { checkout: '' }],
  ['worktrees.removed', { checkout: 'eins', branch: 'a' }, { checkout: 'zwei' }]
])('%s weckt für das verknüpfte Ziel und kein anderes', async (name, payload, other) => {
  const { subscribed, publish, finish, pass, prompts } = await workingChat()
  await subscribed({ links: 'all' })
  await finish()
  publish(name, { environment, ...payload, ...other })
  await pass()
  expect(prompts()).toEqual([])
  publish(name, { environment, ...payload })
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('meldet das Entfernen eines Worktrees, auch wenn er schon fort ist, und endet damit', async () => {
  const { subscribed, publish, finish, pass, prompts, links, events } = await workingChat()
  await subscribed({ links: tree })
  await finish()
  links.state.targets = []
  await pass(LINKS_MS)
  publish('worktrees.removed', { environment, checkout: 'eins', branch: 'a' })
  await pass()
  expect(prompts()).toHaveLength(1)
  expect(events()?.items).toEqual([])
})

it.each([
  ['feature', 'ticket.moved', { ticket: path, from: 'a', to: 'b' }],
  ['feature', 'feature.completed', {}],
  ['epic', 'ticket.created', { ticket: path }],
  ['epic', 'epic.completed', {}]
] as const)('%s: weckt bei %s nur für das eigene', async (kind, name, payload) => {
  const { subscribed, publish, finish, pass, prompts, links, session } = await linkedChat()
  links.state.targets = [{ kind, id: 'chat', title: 'Chat', sessions: [session] }]
  links.marks.save(session, [])
  await subscribed({ links: { kind, id: 'chat' } })
  await finish()
  publish(name, { environment, ...payload, [kind]: 'anderes' })
  publish(name, { environment, ...payload })
  await pass()
  expect(prompts()).toEqual([])
  publish(name, { environment, ...payload, [kind]: 'chat' })
  await pass()
  expect(prompts()).toHaveLength(1)
})

it('Arbeitsstand: weckt bei fremden Änderungen und einem Entzug, nie bei eigenen', async () => {
  const context = '7d0f3c52-9a41-4b6e-8c1d-52e6f0a9b314'
  const { subscribed, publish, finish, pass, prompts, links, session } = await linkedChat()
  links.state.targets = [{ kind: 'work-context', id: context, title: 'Geheimer Titel', sessions: [session] }]
  links.marks.save(session, [])
  await subscribed({ links: 'all' })
  await finish()
  publish('work-context.changed', { environment, context, sessionId: session })
  publish('work-context.changed', { environment, context: crypto.randomUUID() })
  await pass()
  expect(prompts()).toEqual([])
  publish('work-context.changed', { environment, context })
  publish('work-context.access-revoked', { environment, context })
  await pass()
  expect(prompts()).toHaveLength(1)
  expect(prompts()[0]).toContain('work-context.access-revoked')
  expect(prompts()[0]).not.toContain('Geheimer Titel')
})
