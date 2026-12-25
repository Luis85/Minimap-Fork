/**
 * Die Frage des Autopiloten vom Handy beantworten (remote-control/25): Die Antwort beginnt eine Session im Worktree des
 * Pull Requests. Session und Autopilot schreiben nie gleichzeitig in denselben Branch; an GitHub geht von hier nichts.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { ImplOf } from '@src/shared/capabilities'
import type { PrGlance } from '@src/shared/pull-request-view'
import type { RemoteStart } from '@src/shared/remote'
import type { RemoteSources } from '@src/main/remote-control/sources'
import type { Session } from '@src/shared/session'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { inTerminal, root, shared, startable } from './computer'

type Handover = ImplOf<'pull-request-handover', 'main'>
type Branches = NonNullable<RemoteSources['branches']>
const tree = absolutePath('/root/.claude/worktrees/csv')
const question = 'Welches Format?\n- CSV\n- JSON'

/** `/root` mit dem Pull Request #12 im Worktree `csv`; der Autopilot wartet auf eine Antwort. */
async function computer() {
  const folders = fakeNativeFolders()
  const state = { busy: false }
  folders.list = async () => ({ value: [root, tree].map((path) => ({ path, key: path, busy: state.busy })) })
  folders.claim = async (_root, key) => ({ value: { path: absolutePath(key!), key: key!, dispose: () => {} } })
  const glance: PrGlance = {
    id: 'pr-csv',
    number: 12,
    title: 'CSV-Export',
    stage: null,
    draft: true,
    review: false,
    blocked: false,
    blockers: [],
    handover: 'question',
    question
  }
  const rows: Session[] = []
  const order: string[] = []
  const hand = vi.fn<Handover['hand']>(async () => ({ value: true }))
  const asked = vi.fn<Handover['asked']>(async () => ({
    value: { question, title: 'CSV-Export', branch: 'minimap/csv/1', number: 12 }
  }))
  const advance = vi.fn<Branches['advance']>(async () => (order.push('holen'), true))
  const pushed = vi.fn<Branches['pushed']>(async () => true)
  const link = vi.fn<ImplOf<'pull-request-sessions', 'main'>['link']>(async () => ({ value: true }))
  const parts = await shared({
    folders,
    sources: {
      pulls: () => ({
        refresh: async () => ({ value: {} }),
        list: async ({ root: path }) => ({ value: { project: path, items: [glance], syncedAt: null } }),
        read: async () => ({ reason: 'busy' })
      }),
      pullSessions: () => ({ place: async () => ({ value: { worktree: tree, sessions: [] } }), link }),
      pullHandover: () => ({ hand, asked }),
      branches: { advance, pushed }
    }
  })
  const { sources, sessions, provider, chat } = parts
  provider.capabilities = async () => ({ value: startable })
  const start = provider.start
  provider.start = async (input) => (order.push('beginnen'), start(input))
  sources.list.environmentList = async (path) => ({ revision: 1, sessions: path === root ? rows : [] })
  const pull = (await chat.pulls.list()).rows.find(({ project }) => project === 'A')!.id
  const project = (await chat.pulls.sessions(pull))!.startIn!
  const begin = (part: Partial<RemoteStart> = {}) =>
    chat.starts.start(
      {
        request: crypto.randomUUID(),
        project,
        provider: 'fake',
        model: 'm',
        effort: null,
        profile: 'ask-first',
        folder: { pull, question },
        prompt: 'JSON',
        ...part
      },
      () => true
    )
  const resume = () => chat.pulls.hand({ pull, move: 'resume' }, () => true)
  const chats = () => {
    const found = sessions.list(root)
    return 'value' in found ? found.value : []
  }
  return { ...parts, state, glance, rows, order, hand, asked, advance, pushed, link, pull, begin, resume, chats }
}

describe('Antworten', () => {
  it('beginnt eine Session mit Pull Request, Frage und Antwort, auf dem Stand von GitHub', async () => {
    const { begin, sessions, chats, order, advance, link, hand } = await computer()
    expect(await begin()).toHaveProperty('row')
    const found = sessions.find(root, chats()[0]!.sessionId)
    const prompt = 'value' in found ? found.value.entry.conversation.history[0]!.prompt : ''
    expect(prompt).toMatch(/^#12 CSV-Export\n\n> Welches Format\?\n> - CSV\n> - JSON\n\nJSON\n\n/)
    expect(prompt).toContain('HEAD:refs/heads/minimap/csv/1')
    expect(order).toEqual(['holen', 'beginnen'])
    expect(advance).toHaveBeenCalledExactlyOnceWith(tree, 'minimap/csv/1')
    expect(link).toHaveBeenCalledOnce()
    // Weder Kommentar noch Label: Der Autopilot wartet weiter.
    expect(hand).not.toHaveBeenCalled()
  })

  it('zeigt im Chat nur Pull Request, Frage und Antwort', async () => {
    const { begin, chat } = await computer()
    const started = await begin()
    const view = 'row' in started ? await chat.read(started.row.id) : undefined
    expect(view?.turns[0]?.prompt).toBe('#12 CSV-Export\n\n> Welches Format?\n> - CSV\n> - JSON\n\nJSON')
  })

  it.each([
    ['handed', 'der Autopilot inzwischen wieder arbeitet', 'started'],
    ['github', 'GitHub nicht antwortet', 'github'],
    ['no-pull', 'es den Pull Request nicht mehr gibt', 'missing']
  ] as const)('beginnt nicht (%s), wenn %s', async (reason, _why, known) => {
    const { begin, chats, asked, advance } = await computer()
    asked.mockResolvedValue({ reason: known })
    expect(await begin()).toEqual({ reason })
    expect([chats(), advance.mock.calls]).toEqual([[], []])
  })

  it('beginnt nicht, wenn im Worktree jemand schreibt oder er einen anderen Stand hat', async () => {
    const { begin, chats, state, advance, link } = await computer()
    state.busy = true
    expect(await begin()).toEqual({ reason: 'busy' })
    expect(advance).not.toHaveBeenCalled()
    state.busy = false
    advance.mockResolvedValue(false)
    expect(await begin()).toEqual({ reason: 'diverged' })
    expect([chats(), link.mock.calls]).toEqual([[], []])
  })

  it('gilt nur für die Frage, die das Handy zeigte, und nie nur lesend', async () => {
    const { begin, chats, pull } = await computer()
    expect(await begin({ folder: { pull, question: 'Welche Farbe?' } })).toEqual({ reason: 'handed' })
    expect(await begin({ profile: 'read-only' })).toEqual({ reason: 'changed' })
    expect(chats()).toEqual([])
  })

  it.each(['queued', 'running', 'question'] as const)(
    'ist der einzige Weg in den Branch, solange ihn der Autopilot hat: %s',
    async (handover) => {
      const { begin, chats, pull, glance, clock } = await computer()
      glance.handover = handover
      clock.advance(10_000)
      expect(await begin({ folder: { pull } })).toEqual({ reason: 'handed' })
      expect(chats()).toEqual([])
    }
  )
})

describe('Weiter mit Autopilot', () => {
  it('geht, sobald hier niemand mehr arbeitet und alles gepusht ist', async () => {
    const { resume, hand, pushed } = await computer()
    expect(await resume()).toEqual({})
    expect(pushed).toHaveBeenCalledExactlyOnceWith(tree, 'minimap/csv/1')
    expect(hand).toHaveBeenCalledExactlyOnceWith({ root, id: 'pr-csv', move: 'resume' })
  })

  it.each(['running', 'needs-you'] as const)('wartet auf eine Session im Worktree: %s', async (status) => {
    const { resume, hand, rows } = await computer()
    rows.push(inTerminal('darin', { cwd: tree, worktree: tree, location: 'terminal', status }))
    expect(await resume()).toEqual({ reason: 'busy' })
    rows[0]!.status = 'free'
    expect(await resume()).toEqual({})
    expect(hand).toHaveBeenCalledOnce()
  })

  it('geht nicht, während die Antwort beginnt oder ihre Session arbeitet', async () => {
    const { begin, resume, hand, asked } = await computer()
    const reply = await asked({ root, id: 'pr-csv' })
    let go = () => {}
    asked.mockImplementationOnce(() => new Promise((resolve) => (go = () => resolve(reply))))
    const started = begin()
    await vi.waitFor(() => expect(asked).toHaveBeenCalledTimes(2))
    expect(await resume()).toEqual({ reason: 'busy' })
    go()
    expect(await started).toHaveProperty('row')
    expect(await resume()).toEqual({ reason: 'busy' })
    expect(hand).not.toHaveBeenCalled()
  })

  it.each([
    ['unpushed', false],
    ['github', undefined]
  ])('nennt den Grund, wenn der Branch auf GitHub nicht alles hat: %s', async (reason, value) => {
    const { resume, hand, pushed } = await computer()
    pushed.mockResolvedValue(value)
    expect(await resume()).toEqual({ reason })
    expect(hand).not.toHaveBeenCalled()
  })
})
