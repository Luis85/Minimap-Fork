/** Ein Agent verknüpft seinen Chat mit dem, woran er arbeitet (remote-control/238), und was dem Menschen gehört, bleibt. */
import { describe, expect, it, vi } from 'vitest'
import type { LinkTarget } from '@src/main/ports/chat-links'
import { linkedChats } from '@src/main/device-sessions/chat-links'
import { absolutePath, type SessionId } from '@src/shared/brands'
import type { LinkKind, LinkRef } from '@src/shared/sessions/chat-links'
import { openRequests } from '@src/shared/sessions/native-session'
import { memoryLinks } from '@tests/fakes/chat-links'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { sid } from '@tests/fakes/session-id'
import { root, shared, startable } from './computer'

const target = (kind: LinkKind, id: string, more: Partial<LinkTarget> = {}): LinkTarget => ({
  ...{ kind, id, title: `Titel ${id}`, sessions: [] },
  ...more
})
const ticket: LinkRef = { kind: 'ticket', id: 'chat/01' }
const other: LinkRef = { kind: 'ticket', id: 'chat/02' }
const pull: LinkRef = { kind: 'pull-request', id: '372' }
const branch: LinkRef = { kind: 'branch', id: 'feature/x' }
const tree: LinkRef = { kind: 'worktree', id: '.claude/worktrees/x' }
const state: LinkRef = { kind: 'work-context', id: 'k1' }

async function setup(profile: 'read-only' | 'ask-first' | 'allow-all' = 'ask-first') {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const links = memoryLinks([
    target('ticket', 'chat/01'),
    target('ticket', 'chat/02'),
    target('feature', 'chat'),
    target('epic', 'handy'),
    target('pull-request', '372'),
    target('branch', 'feature/x', { title: undefined }),
    target('worktree', '.claude/worktrees/x', { title: undefined }),
    target('work-context', 'k1'),
    target('work-context', 'k2')
  ])
  const { chat, sessions, sources } = await shared({ provider, sources: { links } })
  const project = (await chat.starts.projects()).find(({ name }) => name === 'A')!.id
  const order = { request: crypto.randomUUID(), project, provider: 'fake', model: 'm', effort: null, prompt: 'Baue' }
  await chat.starts.start({ ...order, profile, folder: 'main' }, () => true)
  const all = sessions.relations(root)
  const session = ('value' in all ? all.value : []).at(-1)!.conversation.snapshot.sessionId
  const found = sessions.find(root, session)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  vi.spyOn(sources.clock, 'wait').mockImplementation(() => new Promise(() => {}))
  const { own, disconnect } = linkedChats(sessions, sources)
  const ask = (input: Omit<Parameters<typeof own>[0], 'environment' | 'session'> = {}) =>
    own({ environment: root, session, ...input })
  const asked = () => (item.snapshot.phase === 'active' ? openRequests(item.snapshot) : [])
  async function decide(decision: 'approve' | 'deny') {
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    const { snapshot } = item
    if (snapshot.phase !== 'active') throw Error(snapshot.phase)
    const { requestId, actionId, subject } = asked()[0]!
    await item.answer({ sessionId: session, runId: snapshot.runId, requestId, actionId, subject, decision })
    return subject
  }
  const at = (ref: LinkRef) => links.state.targets.find(({ kind, id }) => kind === ref.kind && id === ref.id)!.sessions
  const human = async (ref: LinkRef) => links.inFile(ref, session)
  return { ask, own, item, links, sessions, session, asked, decide, at, human, disconnect }
}

describe('Verknüpfen', () => {
  it.each<LinkRef>([ticket, { kind: 'feature', id: 'chat' }, { kind: 'epic', id: 'handy' }, pull, state])(
    'verknüpft, nennt und löst $kind $id ohne Rückfrage',
    async (ref) => {
      const { ask, at, session, asked } = await setup()
      const link = { ...ref, title: `Titel ${ref.id}`, by: 'agent' }
      expect(await ask({ link: ref })).toEqual({ value: { links: [link] } })
      expect(at(ref)).toEqual([session])
      expect(await ask()).toEqual({ value: { links: [link] } })
      expect(await ask({ unlink: ref })).toEqual({ value: { links: [] } })
      expect(at(ref)).toEqual([])
      expect(asked()).toEqual([])
    }
  )

  it('merkt Branch und Worktree nur auf dem Rechner, auch mehrere und aus einem Chat, der nur lesen darf', async () => {
    const { ask, at, links, session, asked } = await setup('read-only')
    await ask({ link: branch })
    const both = [
      { ...branch, by: 'agent' },
      { ...tree, by: 'agent' }
    ]
    expect(await ask({ link: { kind: 'worktree', id: `${root}/${tree.id}/` } })).toEqual({ value: { links: both } })
    expect([at(branch), at(tree)]).toEqual([[], []])
    expect(links.saved.get(session)).toMatchObject([branch, tree])
    links.state.targets = links.state.targets.flatMap((one) =>
      one.kind === 'worktree' ? [] : one.kind === 'branch' ? [{ ...one, state: 'merged' as const }] : [one]
    )
    expect(await ask()).toEqual({
      value: {
        links: [
          { ...both[0], state: 'merged' },
          { ...both[1], state: 'gone' }
        ]
      }
    })
    expect(await ask({ unlink: tree })).toMatchObject({ value: { links: [branch] } })
    expect(await ask({ unlink: branch })).toEqual({ value: { links: [] } })
    expect(asked()).toEqual([])
  })

  it('hält neben dem Ticket einen Arbeitsstand und ersetzt ihn nur ausdrücklich', async () => {
    const { ask, at } = await setup()
    const next: LinkRef = { kind: 'work-context', id: 'k2' }
    await ask({ link: ticket })
    await ask({ link: state })
    expect(await ask({ link: next })).toMatchObject({ value: { links: [ticket, state], wouldReplace: [state] } })
    expect(await ask({ link: next, replace: true })).toMatchObject({ value: { links: [ticket, next] } })
    expect(at(state)).toEqual([])
  })

  it('fragt den Menschen, ehe der Chat in einen Arbeitsstand schreibt, aus dem er nur las', async () => {
    const { ask, links, decide, at } = await setup()
    links.state.targets = links.state.targets.map((one) => (one.id === 'k1' ? { ...one, read: true as const } : one))
    const asking = ask({ link: state })
    await decide('deny')
    expect(await asking).toEqual({ reason: 'declined' })
    expect(at(state)).toEqual([])
  })

  it('nimmt Ziele, wie Agenten sie schreiben', async () => {
    const { ask } = await setup()
    await ask({ link: { kind: 'ticket', id: 'chat/1' } })
    expect(await ask({ link: { kind: 'pull-request', id: '#372' } })).toMatchObject({
      value: { links: [ticket, pull] }
    })
  })

  it('verknüpft auch zweimal gleichzeitig nur einmal', async () => {
    const { ask, at, session } = await setup()
    await Promise.all([ask({ link: ticket }), ask({ link: ticket }), ask({ link: pull })])
    expect(at(ticket)).toEqual([session])
    expect(await ask()).toMatchObject({ value: { links: [ticket, pull] } })
  })

  it('sagt zuerst, was es ersetzte, und ersetzt nur ausdrücklich', async () => {
    const { ask, at, session } = await setup()
    await ask({ link: ticket })
    await ask({ link: pull })
    expect(await ask({ link: other })).toMatchObject({ value: { wouldReplace: [ticket] } })
    expect(at(other)).toEqual([])
    const replaced = await ask({ link: other, replace: true })
    expect(replaced).toMatchObject({ value: { links: [other, pull] } })
    expect([at(ticket), at(other)]).toEqual([[], [session]])
  })

  it('lehnt Unbekanntes ab, gleich warum es unbekannt ist, und Ungelesenes anders', async () => {
    const { ask, links } = await setup()
    expect(await ask({ link: { kind: 'ticket', id: 'fremd/01' } })).toEqual({ reason: 'not-found' })
    expect(await ask({ link: ticket, unlink: ticket })).toEqual({ reason: 'one-at-a-time' })
    links.state.targets = links.state.targets.filter(({ kind }) => kind !== 'pull-request')
    links.state.unread = ['pull-request']
    expect(await ask({ link: pull })).toEqual({ reason: 'unavailable' })
  })

  it.each(['busy', 'conflict', 'unavailable'] as const)('sagt, woran das Verknüpfen lag: %s (264)', async (failure) => {
    const { ask, links, human, decide } = await setup()
    Object.assign(links.state, { saves: false, failure })
    expect(await ask({ link: pull })).toEqual({ reason: failure })
    links.state.saves = true
    expect(await ask({ link: pull })).toMatchObject({ value: { links: [pull] } })
    // Auch nach dem Ja des Menschen, und ein alter Grund bleibt nicht stehen.
    await human(ticket)
    links.state.saves = false
    const asked = ask({ unlink: ticket })
    await decide('approve')
    expect(await asked).toEqual({ reason: failure })
  })

  it('unterscheidet, was es erst in einem Worktree gibt, von Unbekanntem (264)', async () => {
    const { ask, links } = await setup()
    const next: LinkRef = { kind: 'epic', id: 'umbau' }
    links.state.unmerged = [next]
    expect(await ask({ link: next })).toEqual({ reason: 'not-merged' })
    expect(await ask({ link: { kind: 'epic', id: 'anderswo' } })).toEqual({ reason: 'not-found' })
  })

  it('kennt nur den Chat des Tokens in seinem Projekt', async () => {
    const { own, session, at } = await setup()
    const foreign = { environment: absolutePath('/other'), session, link: ticket }
    expect(await own(foreign)).toEqual({ reason: 'no-own-chat' })
    expect(await own({ environment: root, session: crypto.randomUUID() as SessionId })).toEqual({
      reason: 'no-own-chat'
    })
    expect(at(ticket)).toEqual([])
  })

  it('schreibt aus einem Chat, der nur lesen darf, keine Datei des Projekts', async () => {
    const { ask, at, human } = await setup('read-only')
    expect(await ask({ link: ticket })).toMatchObject({ value: { links: [ticket] } })
    expect(await ask({ unlink: ticket })).toEqual({ value: { links: [] } })
    expect(at(ticket)).toEqual([])
    await human(ticket)
    expect(await ask({ unlink: ticket })).toEqual({ reason: 'read-only' })
    expect(await ask({ link: other, replace: true })).toEqual({ reason: 'read-only' })
    expect(await ask({ link: pull })).toMatchObject({ value: { links: [ticket, pull] } })
  })

  it('verliert keine Verknüpfung, wenn das Schreiben scheitert', async () => {
    const { ask, links } = await setup()
    await ask({ link: ticket })
    links.state.saves = false
    expect(await ask({ link: other, replace: true })).toEqual({ reason: 'unavailable' })
    links.state.saves = true
    expect(await ask()).toMatchObject({ value: { links: [{ ...ticket, by: 'agent' }] } })
  })
})

describe('Was der Mensch verknüpfte', () => {
  it.each(['ask-first', 'allow-all'] as const)('löst es erst nach seinem Ja (%s)', async (profile) => {
    const { ask, at, human, decide, session } = await setup(profile)
    await human(ticket)
    expect(await ask()).toMatchObject({ value: { links: [{ ...ticket, by: 'human' }] } })
    const outcome = ask({ unlink: ticket })
    await vi.waitFor(() => expect(at(ticket)).toEqual([session]))
    expect(await decide('approve')).toBe('Verknüpfung mit Ticket chat/01: Titel chat/01 lösen?')
    expect(await outcome).toEqual({ value: { links: [], changed: ['chat/01.md'] } })
    expect(await ask()).toEqual({ value: { links: [] } })
  })

  it('nennt die Datei, die sich beim Ersetzen ändert, vorher und nachher', async () => {
    const { ask, human, decide } = await setup()
    await human(ticket)
    expect(await ask({ link: other })).toMatchObject({ value: { wouldChange: ['chat/01.md'] } })
    const outcome = ask({ link: other, replace: true })
    await decide('approve')
    expect(await outcome).toMatchObject({ value: { links: [other], changed: ['chat/01.md'] } })
  })

  it('schweigt über Dateien, wo sich keine ändert', async () => {
    const { ask } = await setup()
    await ask({ link: ticket })
    expect(await ask({ link: other })).not.toHaveProperty('value.wouldChange')
    expect(await ask({ link: other, replace: true })).not.toHaveProperty('value.changed')
  })

  it('ersetzt es erst nach seinem Ja und nach einem Nein nie', async () => {
    const { ask, at, human, decide, session, asked } = await setup()
    await human(ticket)
    expect(await ask({ link: other })).toMatchObject({ value: { wouldReplace: [{ ...ticket, by: 'human' }] } })
    const outcome = ask({ link: other, replace: true })
    expect(await decide('deny')).toMatch(/chat\/02.*statt.*chat\/01/)
    expect(await outcome).toEqual({ reason: 'declined' })
    expect([at(ticket), at(other)]).toEqual([[session], []])
    expect(await ask({ unlink: ticket })).toEqual({ reason: 'declined' })
    expect(asked()).toEqual([])
  })

  it('hält eine Verknüpfung des Menschen auch dann für seine, wenn der Agent sie noch einmal setzt', async () => {
    const { ask, human } = await setup()
    await human(ticket)
    expect(await ask({ link: ticket })).toMatchObject({ value: { links: [{ ...ticket, by: 'human' }] } })
  })

  it('vergisst die Verknüpfung des Agenten, die ein Mensch löste, und fragt danach wieder', async () => {
    const { ask, human, item, disconnect } = await setup()
    await ask({ link: ticket })
    expect(await disconnect(item, ticket)).toBe(true)
    expect(await ask()).toEqual({ value: { links: [] } })
    await human(ticket)
    expect(await ask()).toMatchObject({ value: { links: [{ by: 'human' }] } })
  })
})

describe('Ziele, die sich ändern', () => {
  it('nennt den Stand und was es nicht mehr gibt, statt es zu verschweigen', async () => {
    const { ask, links } = await setup()
    for (const link of [ticket, pull, { kind: 'epic', id: 'handy' } as const]) await ask({ link })
    links.state.targets = links.state.targets
      .filter(({ id }) => id !== ticket.id)
      .map((one) => (one.kind === 'pull-request' ? { ...one, state: 'merged' as const } : one))
    const title = `Titel ${ticket.id}`
    expect(await ask()).toMatchObject({
      value: {
        links: [{ kind: 'epic' }, { ...pull, state: 'merged' }, { ...ticket, title, state: 'gone', by: 'agent' }]
      }
    })
    expect(await ask({ unlink: ticket })).toMatchObject({ value: { links: [{ kind: 'epic' }, pull] } })
  })

  it('folgt einem umbenannten Ziel', async () => {
    const { ask, links } = await setup()
    await ask({ link: ticket })
    links.state.targets = links.state.targets.map((one) => (one.id === ticket.id ? { ...one, id: 'neu/01' } : one))
    expect(await ask()).toMatchObject({ value: { links: [{ id: 'neu/01', was: ticket.id, by: 'agent' }] } })
  })

  it('hält ein anderes Ziel, das ein Mensch danach verknüpfte, nicht für das umbenannte', async () => {
    const { ask, links, human } = await setup()
    await ask({ link: ticket })
    links.state.targets = links.state.targets.filter(({ id }) => id !== ticket.id)
    await human(other)
    expect(await ask()).toMatchObject({
      value: {
        links: [
          { ...other, by: 'human' },
          { ...ticket, state: 'gone' }
        ]
      }
    })
  })

  it('löst auch, was unter einer früheren Kennung der Session gemerkt ist', async () => {
    const { ask, links, sessions, session } = await setup()
    links.saved.set('frueher', [{ ...branch, title: '' }])
    const now = sessions.overview.list(root)
    const renewed = now.sessions.map((one) => (one.id === session ? { ...one, replaces: [sid('frueher')] } : one))
    vi.spyOn(sessions.overview, 'list').mockReturnValue({ ...now, sessions: renewed })
    expect(await ask()).toMatchObject({ value: { links: [branch] } })
    expect(await ask({ unlink: branch })).toEqual({ value: { links: [] } })
  })

  it('nennt eine Verknüpfung weiter, wenn ihre Ablage gerade nicht zu lesen ist', async () => {
    const { ask, links } = await setup()
    await ask({ link: pull })
    links.state.targets = []
    links.state.unread = ['pull-request']
    const answer = await ask()
    expect(answer).toEqual({ value: { links: [{ ...pull, title: 'Titel 372', by: 'agent' }] } })
  })

  it('findet die Verknüpfung unter einer früheren Kennung der Session', async () => {
    const { ask, links, human, sessions, session } = await setup()
    await human(pull)
    links.saved.set('frueher', [{ ...ticket, title: 'Titel chat/01' }])
    links.state.targets = links.state.targets.map((one) =>
      one.id === ticket.id || one.id === pull.id ? { ...one, sessions: ['frueher'] } : one
    )
    expect(await ask()).toEqual({ value: { links: [] } })
    const now = sessions.overview.list(root)
    const renewed = now.sessions.map((one) => (one.id === session ? { ...one, replaces: [sid('frueher')] } : one))
    vi.spyOn(sessions.overview, 'list').mockReturnValue({ ...now, sessions: renewed })
    expect(await ask()).toMatchObject({
      value: {
        links: [
          { ...ticket, by: 'agent' },
          { ...pull, by: 'human' }
        ]
      }
    })
    expect(await ask({ unlink: ticket })).toMatchObject({ value: { links: [pull] } })
  })
})
