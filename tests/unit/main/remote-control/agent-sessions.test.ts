// Bestehende Sessions an einen Agenten hängen (remote-control/535), vom Handy durch das echte Tor.
import { expect, it, vi } from 'vitest'
import { identityOf } from '@src/shared/remote/rows'
import type { RemoteRow } from '@src/shared/remote'
import { agentLinksPath } from '@src/shared/remote/about'
import type { ImplOf } from '@src/shared/capabilities'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { computer, inTerminal, root } from './computer'

type Chats = ImplOf<'inbox-chats', 'main'>
const DESIGN = 'agent:design'
const REVIEW = 'agent:review'
const mayAll = { control: true, start: true }

/** `/root` mit einem Chat und zwei Agenten, `/other` mit zwei Sessions der CLI und einem eigenen Agenten. */
async function setUp() {
  /** Die Agenten je Projekt; `undefined`: Die Inbox lässt sich nicht lesen. */
  const agents: Record<string, string[] | undefined> = { [root]: [DESIGN, REVIEW], '/other': [DESIGN, 'agent:other'] }
  /** Die deaktivierten darunter. */
  const resting = new Set<string>()
  const list = vi.fn<Chats['list']>(async ({ root: at }) => {
    const found = agents[at]
    if (!found) throw new Error('nicht zu lesen')
    const contact = (address: string) => ({ address, name: 'Design' })
    const contacts = found.filter((address) => !resting.has(address)).map(contact)
    return { value: { inbox: at, rows: [], contacts, resting: [...resting].map(contact) } }
  })
  const setup = await computer({ sources: { inboxChats: () => ({ list }) as unknown as Chats } })
  const { rows, chat } = setup
  rows.push(inTerminal('a', { location: 'terminal' }), inTerminal('b', { location: 'terminal', status: 'running' }))
  const device = await pairedDevice(chat, [], mayAll)
  type Device = Pick<typeof device, 'call'>
  const read = async (from: Device = device): Promise<RemoteRow[]> => JSON.parse((await from.call('/sessions')).data)
  const assign = async (ids: string[], agent?: string, from: Device = device) => {
    const [session, ...more] = ids
    const { status, data } = await from.call('/assign', { session, more, ...(agent !== undefined && { agent }) })
    return status === 200 ? (JSON.parse(data) as object) : status
  }
  const listed = await read()
  const own = listed.find(({ kind }) => kind === 'native')!.id
  const cli = listed.filter(({ kind }) => kind === 'terminal').map(({ id }) => id)
  const owners = async () => Object.fromEntries((await read()).map(({ id, agent }) => [id, agent]))
  return { ...setup, agents, resting, list, device, assign, owners, own, cli }
}

it('hängt einen Chat und laufende Sessions im Terminal an und löst sie wieder', async () => {
  const { assign, owners, own, cli, chat } = await setUp()
  const changed = vi.fn()
  const watching = chat.watch('', changed)
  expect(cli).toHaveLength(2)
  expect(await assign([own], REVIEW)).toEqual({})
  expect(await assign(cli, DESIGN)).toEqual({})
  expect(await owners()).toEqual({ [own]: REVIEW, [cli[0]!]: DESIGN, [cli[1]!]: DESIGN })
  // Noch einmal derselbe ist kein Fehler.
  expect(await assign([cli[0]!], DESIGN)).toEqual({})
  expect(await assign([cli[0]!])).toEqual({})
  expect(await owners()).toEqual({ [own]: REVIEW, [cli[0]!]: undefined, [cli[1]!]: DESIGN })
  await vi.waitFor(() => expect(changed).toHaveBeenCalled())
  watching.dispose()
})

it('überschreibt keinen anderen Agenten: Das zweite Gerät erfährt es, und nichts davon ist geändert', async () => {
  const { assign, owners, cli, chat } = await setUp()
  const second = await pairedDevice(chat, [], mayAll)
  const answers = await Promise.all([assign([cli[0]!], DESIGN), assign(cli, 'agent:other', second)])
  expect(answers).toEqual([{}, { reason: 'taken' }])
  expect(await owners()).toMatchObject({ [cli[0]!]: DESIGN, [cli[1]!]: undefined })
})

it('geht bei jeder Session der Liste, wo sie auch läuft', async () => {
  const { assign, rows, device } = await setUp()
  rows.push(inTerminal('c', { location: 'background' }), inTerminal('d', { location: 'terminal', hostApp: 'vscode' }))
  const listed = async (): Promise<RemoteRow[]> => JSON.parse((await device.call('/sessions')).data)
  const elsewhere = (await listed()).filter(({ kind }) => kind === 'terminal')
  expect(new Set(elsewhere.map(({ place }) => place)).size).toBeGreaterThan(1)
  expect(
    await assign(
      elsewhere.map(({ id }) => id),
      DESIGN
    )
  ).toEqual({})
  expect((await listed()).filter(({ agent }) => agent === DESIGN)).toHaveLength(4)
})

it('gibt eine Session frei, deren Agenten es nicht mehr gibt', async () => {
  const { assign, owners, own, agents } = await setUp()
  await assign([own], DESIGN)
  agents[root] = [REVIEW]
  expect(await assign([own], REVIEW)).toEqual({})
  expect((await owners())[own]).toBe(REVIEW)
})

it('lässt einem deaktivierten Agenten seine Sessions und hängt keine neuen an ihn', async () => {
  const { assign, owners, own, cli, resting } = await setUp()
  await assign([own], DESIGN)
  resting.add(DESIGN)
  expect(await assign([own], REVIEW)).toEqual({ reason: 'taken' })
  expect((await owners())[own]).toBe(DESIGN)
  expect(await assign([cli[0]!], DESIGN)).toEqual({ reason: 'no-agent' })
})

it('nimmt keine Session mit, die das Handy nicht mehr sehen darf, auch nicht als weitere', async () => {
  const { assign, owners, cli, rows } = await setUp()
  rows.at(-1)!.archived = true
  expect(await assign(cli, DESIGN)).toEqual({ reason: 'gone' })
  expect((await owners())[cli[0]!]).toBeUndefined()
})

it('nennt an jeder Session eines offenen Projekts, wohin sie gehört', async () => {
  const { device, windows, other } = await setUp()
  const homes = async () => {
    const listed: RemoteRow[] = JSON.parse((await device.call('/sessions')).data)
    return listed.filter(({ kind }) => kind === 'terminal').map(({ home }) => home)
  }
  expect(await homes()).toEqual([expect.any(String), expect.any(String)])
  windows.splice(windows.indexOf(other), 1)
  expect(await homes()).toEqual([undefined, undefined])
})

it('nimmt nur Agenten des eigenen Projekts, auch wenn mehrere Sessions zugleich kommen', async () => {
  const { assign, owners, own, cli, list } = await setUp()
  expect(await assign([own], 'agent:other')).toEqual({ reason: 'no-agent' })
  expect(await assign([own, cli[0]!], REVIEW)).toEqual({ reason: 'no-agent' })
  expect(await assign([cli[0]!], REVIEW)).toEqual({ reason: 'no-agent' })
  expect(new Set(Object.values(await owners()))).toEqual(new Set([undefined]))
  expect(list.mock.calls.every(([{ root: at }]) => at === root || at === '/other')).toBe(true)
})

it('sagt, wenn Session oder Projekt fehlen oder es sich nicht lesen oder speichern lässt', async () => {
  const { assign, owners, own, cli, agents, sources, windows, other } = await setUp()
  expect(await assign([crypto.randomUUID()], DESIGN)).toEqual({ reason: 'gone' })
  expect(await assign([own, crypto.randomUUID()], DESIGN)).toEqual({ reason: 'gone' })
  agents[root] = undefined
  expect(await assign([own], DESIGN)).toEqual({ reason: 'failed' })
  // Zum Lösen braucht es die Agenten nicht.
  expect(await assign([own])).toEqual({})
  agents[root] = [DESIGN]
  const { assign: save } = sources.sessionAgents
  sources.sessionAgents.assign = () => false
  expect(await assign([own], DESIGN)).toEqual({ reason: 'failed' })
  sources.sessionAgents.assign = save
  windows.splice(windows.indexOf(other), 1)
  expect(await assign([own, cli[0]!], DESIGN)).toEqual({ reason: 'closed' })
  expect((await owners())[own]).toBeUndefined()
})

it('braucht das Recht „Zusatzrechte“, auch noch unmittelbar vor dem Speichern', async () => {
  const { assign, owners, own, chat, device, list } = await setUp()
  const reader = await pairedDevice(chat, [], { control: false, start: true })
  expect(await assign([own], DESIGN, reader)).toBe(403)
  const { getMockImplementation } = list
  const read = getMockImplementation.call(list)!
  list.mockImplementation(async (input) => {
    await device.grant({ control: false })
    return read(input)
  })
  expect(await assign([own], DESIGN)).toBe(403)
  expect((await owners())[own]).toBeUndefined()
  expect((await device.call('/assign', { session: own })).status).toBe(400)
})

it('ändert am Lauf nichts und bleibt nach Umbenennen und Archivieren', async () => {
  const { assign, own, sources, sessions, chat } = await setUp()
  const listed = () => sessions.overview.list(root)
  const [before, view] = [structuredClone(listed()), await chat.read(own)]
  await assign([own], DESIGN)
  expect(listed()).toEqual(before)
  expect(await chat.read(own)).toEqual(view)
  const [target] = before.sessions
  const key = identityOf(target!)
  expect(sources.sessionAgents.of(key)).toBe(DESIGN)
  const renamed = { ...target!, title: 'Neuer Name', archived: true }
  expect(sources.sessionAgents.of(identityOf(renamed))).toBe(DESIGN)
})

it('fasst zusammen, womit die Chats eines Agenten verknüpft sind, und liest die Ziele dafür einmal (536)', async () => {
  const { assign, own, cli, device, sources, sessions, chat } = await setUp()
  const carrying = sessions.overview.list(root).sessions[0]!.id
  const { links } = sources
  const session = (await chat.list()).find(({ id }) => id === own)!
  const project = session.projectId ?? session.home!
  const targets = vi.spyOn(links.places, 'targets').mockResolvedValue({
    unread: [],
    targets: [
      { kind: 'ticket', id: 'chat/01', title: 'Eins', sessions: [carrying] },
      { kind: 'epic', id: 'handy', title: 'Handy', sessions: ['fremd'] }
    ]
  })
  const read = async (address: string, at = project) => {
    const { status, data } = await device.call(agentLinksPath(at, address))
    return status === 200 ? (JSON.parse(data) as object) : status
  }
  expect(await read(DESIGN)).toEqual({ links: [] })
  await assign([own, cli[0]!], DESIGN)
  expect(await read(DESIGN)).toEqual({
    links: [{ kind: 'ticket', id: 'chat/01', title: 'Eins', working: true, session: own }]
  })
  expect(targets).toHaveBeenCalledOnce()
  expect(await read(REVIEW)).toEqual({ links: [] })
  expect(await read(DESIGN, crypto.randomUUID())).toBe(404)
  expect((await device.call(`/agent-links/${project}/`)).status).toBe(400)
})
