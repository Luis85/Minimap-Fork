// Remote Control am Server (remote-control/145): nur die gewählten Projekte, ohne Fenster, Terminals nur lesbar.
import { expect, it, vi } from 'vitest'
import { localOwner } from '@src/main/ports/connection'
import type { RemoteControl } from '@src/main/ports/remote-control'
import { remoteShares } from '@src/main/remote-control'
import { shareSources, type RemoteSources } from '@src/main/device-sessions'
import { phoneNames } from '@src/main/device-sessions/phone-ids'
import { servedSources } from '@src/main/device-sessions/served'
import { startNative } from '@src/main/sessions'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { identityOf } from '@src/shared/remote/rows'
import type { RemoteStart } from '@src/shared/remote'
import type { Session } from '@src/shared/session'
import { fakeRemoteShare } from '@tests/fakes/remote-share'
import { directDevice } from '../adapters/remote-control/paired-device'
import { inTerminal, root, route, startable } from './computer'
import { nativeComputer } from './native-computer'

const other = absolutePath('/other')
const third = absolutePath('/third')
const nameOf = phoneNames('schluessel')
const idOf = (session: Pick<Session, 'id' | 'kind'>) => nameOf('session', identityOf(session as Session))

/**
 * Der Kern hat `/root` und `/other` offen, auch mit Fenstern; gewählt ist nur `/root`. In beiden steht ein Chat und eine
 * Session der CLI, in `/third` läuft noch eine.
 */
async function server(agentPages: RemoteSources['agentPages'] = () => undefined) {
  const parts = nativeComputer({ mode: 'complete' })
  const { sessions, sources, provider } = parts
  provider.capabilities = async () => ({ value: startable })
  const rows = new Map<string, Session[]>([
    [root, [inTerminal('eigene', { cwd: root })]],
    [other, [inTerminal('andere')]]
  ])
  sources.list.environmentList = async (path) => ({ revision: 1, sessions: rows.get(path) ?? [] })
  const elsewhere = vi.fn(async () => [{ project: third, session: inTerminal('dritte', { cwd: third }) }])
  sources.list.runningElsewhere = elsewhere
  sources.agentPages = agentPages
  sources.recentEnvironments = () => [
    { path: third, name: 'Third' },
    { path: other, name: 'Other' }
  ]
  const openProject = vi.fn<RemoteSources['openProject']>(async () => {})
  sources.openProject = openProject
  async function chatIn(folder: AbsolutePath) {
    const opened = await sessions.open(folder, undefined, provider.id)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const found = sessions.find(folder, sessionId)
    if ('reason' in found) throw Error(found.reason)
    const options = { model: 'm', effort: null, profile: 'read-only' as const }
    const draft = { sessionId, commandId: crypto.randomUUID(), options, references: [], prompt: `Chat in ${folder}` }
    await startNative(found.value, draft, { current: () => true })
    return sessionId
  }
  const [own, foreign] = [await chatIn(root), await chatIn(other)]
  const chosen = [root]
  const host = vi.fn<RemoteControl>(async () => fakeRemoteShare())
  // Die Kopplung ist hier die des Tests; dass sie getrennt sind, prüft `serve-share.test.ts`.
  const { devices, certificate, admin } = parts.stock
  await devices.start()
  const served = servedSources(sources, { host, devices, certificate }, () => chosen)
  served.ownerOf = (path) => (chosen.includes(path) ? localOwner(() => chosen.includes(path)) : undefined)
  const shares = remoteShares(shareSources(sessions, served))
  await shares.change({ enabled: true }, admin)
  const chat = await directDevice(host.mock.calls[0]![0], parts.stock)
  return { ...parts, chosen, own, foreign, elsewhere, openProject, chat, phone: await route(chat) }
}

it('zeigt nur die gewählten Projekte und ihre Sessions, auch wenn andere im selben Kern offen sind', async () => {
  const { phone, own, elsewhere, chat } = await server()
  const rows = await phone.rows()
  expect(rows.map(({ id }) => id).sort()).toEqual(
    [idOf({ id: own, kind: 'native' }), idOf(inTerminal('eigene'))].sort()
  )
  expect(elsewhere).not.toHaveBeenCalled()
  const project = { id: nameOf('project', root), name: 'root' }
  expect(chat.projects.list()).toEqual([project])
  expect(await chat.starts.projects()).toEqual([{ ...project, worktree: true }])
})

it('gibt eine fremde Session oder ein fremdes Projekt auch mit bekannter Kennung nicht her', async () => {
  const { phone, foreign, chat, openProject, provider } = await server()
  const readImage = vi.fn(async () => ({ type: 'image/png', data: 'iVBORw0KGgo=' }))
  provider.sentImage = readImage
  await phone.rows()
  const strangers = [idOf({ id: foreign, kind: 'native' }), idOf(inTerminal('andere')), idOf(inTerminal('dritte'))]
  for (const id of strangers) {
    for (const way of ['/chat/', '/history/']) expect((await phone.get(way + id)).status).not.toBe(200)
    expect(await phone.post('/prompt', { id, prompt: 'Hallo', sequence: 1 })).not.toBe(204)
    expect(await phone.post('/action', { id, decision: 'interrupt', sequence: 1 })).not.toBe(204)
    const target = { id, sequence: 1 }
    for (const action of [
      { ...target, decision: 'withdraw' as const, message: crypto.randomUUID() },
      { ...target, decision: 'go-on' as const }
    ])
      expect(await chat.act(action, () => true)).toHaveProperty('reason')
    expect(await chat.read(id)).toBeUndefined()
    expect(await chat.image(id, crypto.randomUUID(), 0)).toBeUndefined()
    expect(readImage).not.toHaveBeenCalled()
    expect(await chat.find({ session: id }, 'a')).toBeUndefined()
    expect(await chat.send(id, 'Hallo', 1, () => true)).toHaveProperty('reason')
  }
  for (const path of [other, third]) {
    const project = nameOf('project', path)
    expect(await chat.starts.offer(project)).toBeUndefined()
    expect(await chat.find({ project }, 'a')).toBeUndefined()
    expect(await chat.projects.open({ request: crypto.randomUUID(), project }, () => true)).toEqual({
      reason: 'missing'
    })
  }
  expect(openProject).not.toHaveBeenCalled()
})

it('gibt nur Berichte der gewählten Projekte her (remote-control/369)', async () => {
  const ids = new Map([
    [root as string, 'eigener'],
    [other as string, 'fremder']
  ])
  const pageIn = (folder: string) => ({
    ...{ id: ids.get(folder)!, title: 'Stand', purpose: 'report' as const, session: 's' },
    ...{ createdAt: 1, changedAt: 1, revised: false, savedAt: [1] }
  })
  const drawn = { version: 1, entry: 'index.html' }
  const { chat, chosen } = await server(() => ({
    list: async ({ root: folder }) => ({ value: { access: 'on', pages: [pageIn(folder)], gone: [] } }),
    read: async ({ root: folder, id }) =>
      ids.get(folder) === id
        ? { value: { page: pageIn(folder), folder: absolutePath(folder), drawn } }
        : { reason: 'missing' },
    file: async () => ({ value: { data: new Uint8Array([1]), type: 'text/html' } }),
    allow: async () => ({ reason: 'unsaved' })
  }))
  expect((await chat.pages.list()).rows.map(({ id }) => id)).toEqual(['eigener'])
  expect(await chat.pages.read('eigener')).toMatchObject({ row: { id: 'eigener' }, drawn })
  expect(await chat.pages.read('fremder')).toBeUndefined()
  expect(await chat.pages.file('fremder', 1, 'index.html')).toBeUndefined()
  chosen.splice(0)
  expect(await chat.pages.read('eigener')).toBeUndefined()
})

it('lässt ein Projekt weg, sobald es nicht mehr offen ist', async () => {
  const { phone, own, chosen, chat } = await server()
  const id = idOf({ id: own, kind: 'native' })
  await phone.rows()
  expect(await chat.read(id)).toBeDefined()
  chosen.splice(0)
  expect(await phone.rows()).toEqual([])
  expect(await chat.read(id)).toBeUndefined()
  expect(chat.projects.list()).toEqual([])
})

it('beginnt einen Chat ohne Fenster, im Projektordner und in einem neuen Worktree', async () => {
  const { chat, sources } = await server()
  const create = vi.spyOn(sources.start.worktrees, 'create')
  const order = (folder: 'main' | 'worktree'): RemoteStart => ({
    ...{ request: crypto.randomUUID(), project: nameOf('project', root), provider: 'fake', model: 'm', effort: null },
    ...{ profile: 'ask-first', folder, prompt: 'Baue den Export' }
  })
  const started = await chat.starts.start(order('main'), () => true)
  if ('reason' in started) throw Error(started.reason)
  expect(await chat.send(started.row.id, 'Weiter', (await chat.read(started.row.id))!.sequence, () => true)).toEqual({
    value: true
  })
  await chat.starts.start(order('worktree'), () => true)
  const owner = create.mock.calls[0]![1].owner
  expect(owner.kind).toBe('local')
  expect(owner.isClosed()).toBe(false)
})

it('zeigt ein Terminal nur zum Lesen', async () => {
  const { chat, phone, a, sources } = await server()
  sources.terminals.terminalOwner = () => a
  await phone.rows()
  const id = idOf(inTerminal('eigene'))
  const view = await chat.read(id)
  expect(view?.writable).toBe(false)
  expect(await chat.send(id, 'Hallo', view!.sequence, () => true)).toHaveProperty('reason')
})
