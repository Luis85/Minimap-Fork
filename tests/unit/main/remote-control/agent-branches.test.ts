/** Ein Agent zweigt aus seinem eigenen Chat ab (remote-control/211): Frage, Worktree, Grenzen und Wiederholung. */
import { describe, expect, it, vi } from 'vitest'
import type { AgentBranches } from '@src/main/device-sessions'
import { agentBranches } from '@src/main/device-sessions/agent-branches'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { openRequests } from '@src/shared/sessions/native-session'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { root, shared, startable } from './computer'

const tree = absolutePath('/root-tree')
const task = 'Schreibe die Tests für den Export.'

async function setup(profile: 'ask-first' | 'read-only' | 'allow-all' = 'ask-first', data = nativeAppData()) {
  const folders = fakeNativeFolders()
  folders.list = async () => ({ value: [root, tree].map((path) => ({ path, key: path, busy: false })) })
  folders.claim = async (_root, key) => ({
    value: { path: key === tree ? tree : root, key: key ?? root, dispose: () => {} }
  })
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const parts = await shared({ provider, folders, data })
  const { chat, sessions, sources, clock } = { ...parts, clock: parts.sources.clock }
  const create = vi.fn<typeof sources.start.worktrees.create>(async () => ({ path: tree, branch: 'minimap/zweig' }))
  sources.start.worktrees.create = create
  // Der Aufruf gibt auf, sobald der Test es sagt.
  let giveUp = () => {}
  vi.spyOn(clock, 'wait').mockImplementation(() => new Promise((done) => (giveUp = done)))
  const branch: AgentBranches = agentBranches(sessions, sources)
  const all = () => {
    const found = sessions.relations(root)
    return 'value' in found ? found.value : []
  }
  const begin = async (prompt: string) => {
    const project = (await chat.starts.projects()).find(({ name }) => name === 'A')!.id
    const order = { request: crypto.randomUUID(), project, provider: 'fake', model: 'm', effort: null, prompt }
    const started = await chat.starts.start({ ...order, profile, folder: 'main' }, () => true)
    if ('reason' in started) throw Error(started.reason)
    return all().at(-1)!.conversation.snapshot.sessionId
  }
  const item = (id: SessionId) => {
    const found = sessions.find(root, id)
    if ('reason' in found) throw Error(found.reason)
    return found.value
  }
  const asked = (id: SessionId) => {
    const { snapshot } = item(id)
    return snapshot.phase === 'active' ? openRequests(snapshot).map((request) => ({ ...request, snapshot })) : []
  }
  /** Der Mensch beantwortet die offene Frage dieses Chats. */
  async function decide(id: SessionId, decision: 'approve' | 'deny') {
    await vi.waitFor(() => expect(asked(id)).toHaveLength(1))
    const [{ requestId, actionId, subject, snapshot }] = asked(id) as [ReturnType<typeof asked>[number]]
    const { sessionId, runId } = snapshot
    return item(id).answer({ sessionId, runId, requestId, actionId, subject, decision })
  }
  const order = (session: SessionId, part = {}) => ({ environment: root, session, task, ...part })
  /** Ein Zweig, dem der Mensch zustimmt. */
  async function branched(session: SessionId, part = {}) {
    const [outcome] = await Promise.all([branch(order(session, part)), decide(session, 'approve')])
    if ('reason' in outcome) throw Error(outcome.reason)
    return outcome.value.chat
  }
  return {
    ...parts,
    provider,
    create,
    branch,
    begin,
    item,
    asked,
    decide,
    order,
    branched,
    all,
    giveUp: () => giveUp()
  }
}

describe('chat.branch', () => {
  it('fragt mit der Aufgabe, beginnt nach der Zustimmung im eigenen Worktree und lässt den Chat arbeiten', async () => {
    const { asked, begin, branch, create, decide, item, order, provider } = await setup()
    const own = await begin('Plane den Export')
    provider.report(own, { kind: 'completed', runId: (item(own).snapshot as { runId: string }).runId })
    await item(own).start({
      sessionId: own,
      commandId: 'zwei',
      expectedSequence: item(own).snapshot.sequence,
      options: { model: 'm', effort: null, profile: 'approval', shell: true },
      references: [],
      prompt: 'Lagere die Tests aus',
      framed: 'Lagere die Tests aus'
    } as Parameters<ReturnType<typeof item>['start']>[0])
    const outcome = branch(order(own, { name: '  Tests  zum Export ' }))
    await vi.waitFor(() => expect(asked(own)).toMatchObject([{ kind: 'branch' }]))
    expect(asked(own)[0]!.subject).toBe(`Tests zum Export\n\n${task}`)
    expect(create).not.toHaveBeenCalled()
    await decide(own, 'approve')
    const done = await outcome
    if ('reason' in done) throw Error(done.reason)
    expect(done.value.name).toBe('Tests zum Export')
    const { entry } = item(done.value.chat)
    expect(entry).toMatchObject({ title: 'Tests zum Export', cwd: tree, branch: { agent: true } })
    expect(entry.branch!.from).toEqual([{ sessionId: own, turn: item(own).entry.conversation.history[0]!.commandId }])
    const first = entry.conversation.history[0]!.prompt
    expect(first.startsWith(task)).toBe(true)
    expect(first).toContain('Plane den Export')
    expect(entry.conversation.snapshot).toMatchObject({ config: { profile: 'approval', shell: true } })
    expect(item(own).snapshot).toMatchObject({ phase: 'active', pending: [] })
  })

  it('steht am Rechner unter seinem Ursprung und nennt ihn auf dem Handy', async () => {
    const { begin, branched, chat, sessions } = await setup()
    const own = await begin('Plane')
    const child = await branched(own, { name: 'Tests' })
    const row = sessions.overview.list(root).sessions.find(({ id }) => id === child)
    expect(row).toMatchObject({ title: 'Tests', origins: [own], startedFrom: own })
    const rows = await chat.list()
    const origin = rows.find(({ title }) => title === 'Plane')!
    expect(rows.find(({ title }) => title === 'Tests')).toMatchObject({ origins: [{ session: origin.id }] })
  })

  it('startet nach dem Ablehnen nichts und fragt im selben Auftrag nicht noch einmal', async () => {
    const { all, asked, begin, branch, create, decide, order } = await setup()
    const own = await begin('Plane')
    const [outcome] = await Promise.all([branch(order(own)), decide(own, 'deny')])
    expect(outcome).toEqual({ reason: 'declined' })
    expect(await branch(order(own))).toEqual({ reason: 'declined' })
    expect(asked(own)).toEqual([])
    expect(create).not.toHaveBeenCalled()
    expect(all()).toHaveLength(1)
  })

  it('fragt unter „Alles erlauben“ nicht, und der Zweig erbt es nicht', async () => {
    const { asked, begin, branch, item, order } = await setup('allow-all')
    const own = await begin('Plane')
    const outcome = await branch(order(own))
    expect(asked(own)).toEqual([])
    if ('reason' in outcome) throw Error(outcome.reason)
    expect(item(own).entry.allowsAll).toBe(true)
    expect(item(outcome.value.chat).entry.allowsAll).toBeUndefined()
    expect(item(outcome.value.chat).grants()).toEqual([])
  })

  it('„Alles erlauben“ beantwortet auch die Frage, die schon dasteht', async () => {
    const { asked, begin, branch, item, order } = await setup()
    const own = await begin('Plane')
    const outcome = branch(order(own))
    await vi.waitFor(() => expect(asked(own)).toHaveLength(1))
    expect(item(own).allowAll(true)).toEqual({ value: true })
    expect(await outcome).toHaveProperty('value.chat')
    expect(asked(own)).toEqual([])
  })

  it('antwortet ohne Entscheidung „noch offen“; derselbe Aufruf bekommt danach das Ergebnis', async () => {
    const { all, asked, begin, branch, decide, giveUp, order } = await setup()
    const own = await begin('Plane')
    const first = branch(order(own))
    await vi.waitFor(() => expect(asked(own)).toHaveLength(1))
    giveUp()
    expect(await first).toEqual({ reason: 'pending' })
    await decide(own, 'approve')
    const second = await branch(order(own))
    expect(second).toHaveProperty('value.chat')
    expect(all()).toHaveLength(2)
  })

  it('beginnt mit demselben Aufruf nur einen Zweig: zugleich, danach und nach einem Neustart', async () => {
    const data = nativeAppData()
    const { all, asked, begin, branch, decide, order } = await setup('ask-first', data)
    const own = await begin('Plane')
    const both = [branch(order(own)), branch(order(own))]
    await decide(own, 'approve')
    const [one, two] = await Promise.all(both)
    expect(one).toEqual(two)
    expect(await branch(order(own))).toEqual(one)
    expect(asked(own)).toEqual([])
    expect(all()).toHaveLength(2)
    const later = await setup('ask-first', data)
    expect(await later.branch(later.order(own))).toEqual(one)
    expect(later.all()).toHaveLength(2)
  })

  it('beginnt aus einem Zweig eines Agenten keinen weiteren', async () => {
    const { all, begin, branch, branched, order } = await setup()
    const child = await branched(await begin('Plane'))
    expect(await branch(order(child, { task: 'Weiter' }))).toEqual({ reason: 'is-branch' })
    expect(all()).toHaveLength(2)
  })

  it('lässt je Chat drei zugleich arbeiten; ein beendeter macht Platz', async () => {
    const { all, begin, branch, branched, item, order, provider } = await setup()
    const own = await begin('Plane')
    const first = await branched(own, { task: 'Eins' })
    await branched(own, { task: 'Zwei' })
    await branched(own, { task: 'Drei' })
    expect(await branch(order(own, { task: 'Vier' }))).toEqual({ reason: 'too-many-branches' })
    expect(all()).toHaveLength(4)
    provider.report(first, { kind: 'completed', runId: (item(first).snapshot as { runId: string }).runId })
    await branched(own, { task: 'Vier' })
    expect(all()).toHaveLength(5)
  })

  it('zählt auch offene Fragen zur Grenze', async () => {
    const { asked, begin, branch, order } = await setup()
    const own = await begin('Plane')
    for (const name of ['Eins', 'Zwei', 'Drei']) void branch(order(own, { task: name }))
    await vi.waitFor(() => expect(asked(own)).toHaveLength(3))
    expect(await branch(order(own, { task: 'Vier' }))).toEqual({ reason: 'too-many-branches' })
  })

  it.each(['worktree', 'setup'] as const)(
    'startet ohne Worktree nichts (%s); ein neuer Versuch geht',
    async (reason) => {
      const { all, begin, branch, branched, create, decide, order } = await setup()
      const own = await begin('Plane')
      create.mockResolvedValueOnce({ reason })
      const [outcome] = await Promise.all([branch(order(own)), decide(own, 'approve')])
      expect(outcome).toEqual({ reason: 'no-worktree' })
      expect(all()).toHaveLength(1)
      await branched(own)
      expect(all()).toHaveLength(2)
    }
  )

  it('lagert aus einem nur lesenden Chat und ohne eigenen Chat nichts aus', async () => {
    const { all, begin, branch, order } = await setup('read-only')
    const own = await begin('Plane')
    expect(await branch(order(own))).toEqual({ reason: 'read-only' })
    expect(await branch(order(crypto.randomUUID() as SessionId))).toEqual({ reason: 'no-own-chat' })
    expect(all()).toHaveLength(1)
  })

  it('nimmt die Frage mit dem Ende des Auftrags zurück, statt es aufzuhalten', async () => {
    const { all, asked, begin, branch, item, order, provider } = await setup()
    const own = await begin('Plane')
    const outcome = branch(order(own))
    await vi.waitFor(() => expect(asked(own)).toHaveLength(1))
    provider.report(own, { kind: 'completed', runId: (item(own).snapshot as { runId: string }).runId })
    expect(await outcome).toEqual({ reason: 'pending' })
    expect(item(own).snapshot).toMatchObject({ phase: 'free', lastRun: { result: { kind: 'completed' } } })
    expect(all()).toHaveLength(1)
  })
})
