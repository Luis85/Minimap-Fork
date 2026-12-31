// Epics und Features im Backlog des Handys (remote-control/325): was der Rechner über Chats daran sagt.
import { expect, it, vi } from 'vitest'
import type { BacklogFeature, BacklogFeatures } from '@src/main/ports/backlog-features'
import { pullFeatures } from '@src/main/device-sessions/pull-features'
import type { NativeItem, PullSessions, PullViews } from '@src/main/device-sessions/sources'
import type { RemoteTarget } from '@src/main/device-sessions/visible-sessions'
import type { Session } from '@src/shared/session'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { noContent, noPast } from '@tests/fakes/pull-views'
import { sid } from '@tests/fakes/session-id'
import { absolutePath } from '@src/shared/brands'
import { inTerminal, root, shared } from './computer'

const branch = absolutePath('/root/.claude/worktrees/pr-1')
const tickets = { open: 2, built: 1, human: 0 }
const feature = (id: string, sessions: string[] = [], part: Partial<BacklogFeature> = {}): BacklogFeature => ({
  ...{ id, title: id, tickets, sessions: new Set(sessions.map(sid)) },
  ...part
})

async function computer(features: BacklogFeature[], named: string[] = []) {
  const folders = fakeNativeFolders()
  folders.list = async () => ({ value: [root, branch].map((path) => ({ path, key: path, busy: false })) })
  const rows: Session[] = []
  const read = vi.fn<BacklogFeatures['read']>(async (path) => ({
    epics: [{ id: 'bau', title: 'Bauen' }],
    features: path === root ? features : [],
    revision: 'r1'
  }))
  const rank = vi.fn<BacklogFeatures['rank']>(async (_root, _order, authorized) =>
    authorized() ? { revision: 'r2' } : { reason: 'gone' }
  )
  const glance = { id: 'pr', title: 'CSV', stage: null, draft: true, review: false, blocked: false, blockers: [] }
  const views: PullViews = {
    past: noPast,
    content: noContent,
    refresh: async () => ({ value: {} }),
    read: async () => ({ reason: 'busy' }),
    list: async ({ root: path }) => ({
      value: { project: path, items: [{ ...glance, features: named }], syncedAt: null }
    })
  }
  const place = { worktree: branch, branch: 'csv', sessions: [] }
  const places = vi.fn<PullSessions['places']>(async ({ root: path }) => ({
    value: path === root ? [{ id: 'pr', ...place }] : []
  }))
  const pullSessions: PullSessions = {
    ...{ places, place: async () => ({ value: place }), known: async () => ({ value: [] }) },
    ...{ link: async () => ({ value: true }), unlink: async () => ({ value: true }) }
  }
  const parts = await shared({
    folders,
    sources: { features: { read, rank }, pulls: () => views, pullSessions: () => pullSessions }
  })
  parts.sources.list.environmentList = async (path) => ({ revision: 1, sessions: path === root ? rows : [] })
  const chat = (id: string, status: Session['status'], ago: number, part: Partial<Session> = {}) =>
    void rows.push(
      inTerminal(id, { status, cwd: root, location: 'terminal', lastActivity: parts.clock.now() - ago, ...part })
    )
  const list = async () => (await parts.chat.pulls.withFeatures()).features?.filter(({ project }) => project === 'A')
  return { ...parts, read, rank, places, addChat: chat, list }
}

it('nennt an einem Feature seinen Chat ohne Pull Request; wartet einer, gilt das, mit der längsten Wartezeit', async () => {
  const { addChat, list, ...parts } = await computer([
    feature('wartet', ['a', 'b', 'c'], { epic: 'bau' }),
    feature('läuft', ['d']),
    feature('ruht', ['e']),
    feature('leer')
  ])
  addChat('a', 'running', 1_000)
  addChat('b', 'needs-you', 5_000)
  addChat('c', 'needs-you', 9_000)
  addChat('d', 'running', 2_000)
  addChat('e', 'free', 60_000)
  const base = { project: 'A', tickets }
  const { chat } = parts
  await chat.list()
  const found = await list()
  const names = new Map((await chat.list()).map(({ id, title }) => [id, title]))
  // Zuerst, was wartet, dann, was arbeitet, je das Neueste zuerst (326).
  expect(found?.map(({ chats }) => chats?.map((id) => names.get(id)))).toEqual([
    ['b', 'c', 'a'],
    ['d'],
    ['e'],
    undefined
  ])
  expect(found?.map(({ chats: _chats, ...rest }) => rest)).toEqual([
    { ...base, id: 'wartet', title: 'wartet', epic: 'bau', chat: 'waiting', waitingMs: 9_000, quietMs: 1_000 },
    { ...base, id: 'läuft', title: 'läuft', chat: 'running', quietMs: 2_000 },
    { ...base, id: 'ruht', title: 'ruht', quietMs: 60_000 },
    { ...base, id: 'leer', title: 'leer' }
  ])
})

it('zählt einen Chat nicht, der zu einem offenen Pull Request gehört, und keinen, solange das offen ist', async () => {
  const { addChat, list, places, clock } = await computer([feature('export', ['darin', 'früher'])])
  addChat('darin', 'needs-you', 1_000, { cwd: branch, worktree: branch })
  expect((await list())?.[0]).not.toHaveProperty('chat')
  clock.advance(20_000)
  addChat('neu', 'needs-you', 1_000, { replaces: [sid('früher')] })
  expect((await list())?.[0]).toHaveProperty('chat', 'waiting')
  clock.advance(20_000)
  places.mockResolvedValue({ reason: 'busy' })
  expect((await list())?.[0]).not.toHaveProperty('chat')
})

it('lässt eingestellte Features weg, solange niemand daran arbeitet', async () => {
  const sunset = { sunset: true as const }
  const { list } = await computer([feature('weg', [], sunset), feature('doch', [], sunset)], ['doch'])
  expect((await list())?.map(({ id }) => id)).toEqual(['doch'])
})

it('liest das Board nur für die Ansicht „Features“; lässt es sich nicht lesen, bleibt die Arbeit da', async () => {
  const { chat, read } = await computer([feature('export')])
  const plain = await chat.pulls.list()
  expect(read).not.toHaveBeenCalled()
  expect(plain).not.toHaveProperty('features')
  read.mockRejectedValue(Error('weg'))
  const without = await chat.pulls.withFeatures()
  expect(without.rows).toHaveLength(plain.rows.length)
  expect(without).not.toHaveProperty('features')
})

it('rechnet einen Chat zu dem Feature, das an seiner ersten Nachricht hing oder aus dessen Idee er kam', async () => {
  const targets = ['idee', 'angehängt', 'später', 'ohne'].map((id) => ({
    session: { id: sid(id), status: 'free', lastActivity: 0 }
  })) as unknown as RemoteTarget[]
  const ref = { kind: 'minimap-item', item: 'feature', id: 'export' }
  const entries = [
    { idea: { area: 'export' }, conversation: { history: [] } },
    { conversation: { history: [{ references: [ref] }] } },
    { conversation: { history: [{}, { references: [ref] }] } },
    { conversation: { history: [{ references: [{ ...ref, item: 'ticket' }] }] } }
  ]
  const read = pullFeatures({
    board: {
      read: async () => ({ epics: [], features: [feature('export')], revision: 'r1' }),
      rank: async () => ({ reason: 'gone' })
    },
    remote: { collect: async () => new Map(targets.map((target) => [target.session.id, target])) },
    looseIn: async () => [],
    chatAt: (target) => ({ entry: entries[targets.indexOf(target)] }) as unknown as NativeItem,
    knownId: ({ id }) => id,
    now: () => 0
  })
  expect((await read({ path: root, name: 'A' }, []))?.features[0]?.chats).toEqual([sid('idee'), sid('angehängt')])
})

it('nennt je Projekt, womit sich die Rangfolge ordnen lässt, und reicht eine Bewegung nur dorthin weiter (327)', async () => {
  const { chat, rank } = await computer([feature('export', [], { epic: 'bau' })])
  const { projects } = await chat.pulls.withFeatures()
  const { ranking } = projects.find(({ name }) => name === 'A')!
  expect(ranking).toEqual({ project: expect.any(String), revision: 'r1' })
  const order = { kind: 'feature', id: 'export', spot: { how: 'top' }, revision: 'r1' } as const
  const to = { ...order, project: ranking!.project }
  expect(await chat.pulls.rank(to, () => true)).toEqual({ revision: 'r2' })
  expect(rank).toHaveBeenCalledExactlyOnceWith(root, order, expect.any(Function))
  // Das Recht des Geräts endete währenddessen, oder das Projekt ist keines der offenen.
  expect(await chat.pulls.rank(to, () => false)).toEqual({ reason: 'gone' })
  rank.mockClear()
  const other = { ...order, project: '0b7a1f52-6f0c-4b7e-9a55-3f1d2c4e5a60' }
  expect(await chat.pulls.rank(other, () => true)).toEqual({ reason: 'gone' })
  expect(rank).not.toHaveBeenCalled()
})
