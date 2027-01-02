// Wer Inbox und Agenten am Server lesen und ändern darf (remote-control/80, 81), geprüft mit gültigem Zugang.
import { jpegAvatar } from '@tests/fakes/avatar'
import { createHash } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import type { RemoteAgents, RemoteInbox } from '@src/main/ports/remote-control'
import { editableProfile } from '@src/shared/agent-inbox/profile-fields'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const project = crypto.randomUUID()
const chatId = crypto.randomUUID()
function computer() {
  const state = { on: true }
  const inbox = {
    available: () => state.on,
    list: vi.fn<RemoteInbox['list']>(async () => ({ rows: [], projects: [] })),
    read: vi.fn<RemoteInbox['read']>(async (id) => (id === chatId ? { reason: 'unavailable' } : undefined)),
    act: vi.fn<RemoteInbox['act']>(async () => ({ chat: chatId }))
  }
  const agents = {
    available: () => state.on,
    list: vi.fn<RemoteAgents['list']>(async () => []),
    read: vi.fn<RemoteAgents['read']>(async () => ({ version: 'v1', fields: editableProfile() })),
    order: vi.fn<RemoteAgents['order']>(async (_order, authorized) =>
      authorized() ? { id: 'a' } : { reason: 'missing' }
    )
  }
  return { chat: fakeRemoteChat({ inbox, agents }), inbox, agents, state }
}
const letter = (body = 'Hallo') => ({
  request: crypto.randomUUID(),
  project,
  move: { kind: 'begin', to: 'agent:reviewer', body }
})
const change = (body = 'Du testest.') => ({
  kind: 'save',
  request: crypto.randomUUID(),
  project,
  write: { kind: 'new', fields: { ...editableProfile(), name: 'Tester', body } },
  confirmed: false
})

it('lässt jedes gekoppelte Gerät lesen und nennt das Angebot im Strom', async () => {
  const { chat, agents } = computer()
  const { call, follow } = await pairedDevice(chat, cleanups)
  expect((await follow()).headers['x-minimap-inbox']).toBe('true')
  expect((await call('/inbox')).status).toBe(200)
  expect((await call('/inbox-chat/' + chatId)).status).toBe(200)
  expect((await call('/inbox-chat/' + crypto.randomUUID())).status).toBe(404)
  expect((await call('/agents')).status).toBe(200)
  expect((await call(`/agent/${project}/reviewer`)).status).toBe(200)
  expect(agents.read).toHaveBeenCalledExactlyOnceWith(project, 'reviewer')
  expect((await call(`/agent/${project}/..%2fgeheim`)).status).toBe(400)
  expect((await call('/agent/shop/reviewer')).status).toBe(400)
})

it('schreibt in die Inbox nur mit dem Recht zu starten', async () => {
  const { chat, inbox } = computer()
  const { call, grant } = await pairedDevice(chat, cleanups, { control: true })
  expect((await call('/inbox', letter())).status).toBe(403)
  // Auch wer antippt oder anhält, braucht das Recht (remote-control/504).
  const order = { kind: 'order', chat: chatId, order: crypto.randomUUID(), action: 'run' }
  for (const move of [order, { kind: 'halt', chat: chatId, on: true }])
    expect((await call('/inbox', { ...letter(), move })).status).toBe(403)
  expect(inbox.act).not.toHaveBeenCalled()
  await grant({ start: true })
  expect(await call('/inbox', letter())).toEqual({ status: 200, data: JSON.stringify({ chat: chatId }) })
  expect((await call('/inbox', { ...letter(), move: { kind: 'loeschen' } })).status).toBe(400)
  expect(inbox.act).toHaveBeenCalledOnce()
})

it('hält mit dem Recht zu starten an, setzt aber nur mit dem Recht für Freigaben fort (remote-control/504)', async () => {
  const { chat, inbox } = computer()
  const { call, grant } = await pairedDevice(chat, cleanups, { start: true })
  const halt = (on: boolean) => call('/inbox', { ...letter(), move: { kind: 'halt', chat: chatId, on } })
  expect((await halt(true)).status).toBe(200)
  expect((await halt(false)).status).toBe(403)
  expect(inbox.act).toHaveBeenCalledOnce()
  await grant({ start: true, control: true })
  expect((await halt(false)).status).toBe(200)
  await grant({ control: true, start: false })
  expect((await halt(false)).status).toBe(403)
  expect(inbox.act).toHaveBeenCalledTimes(2)
})

it('ändert Agenten nur mit beiden Rechten, auch wenn eines während der Arbeit entfällt', async () => {
  const { chat, agents } = computer()
  const { call, grant } = await pairedDevice(chat, cleanups, { start: true })
  expect((await call('/agents', change())).status).toBe(403)
  await grant({ start: false, control: true })
  expect((await call('/agents', change())).status).toBe(403)
  expect(agents.order).not.toHaveBeenCalled()
  await grant({ start: true })
  expect(JSON.parse((await call('/agents', change('x'.repeat(60_000)))).data)).toEqual({ id: 'a' })
  agents.order.mockImplementationOnce(async (_order, authorized) => {
    await grant({ control: false })
    return authorized() ? { id: 'a' } : { reason: 'missing' }
  })
  // Gründe stehen im Inhalt; geändert ist nichts.
  expect(JSON.parse((await call('/agents', change())).data)).toEqual({ reason: 'missing' })
})

it('kennt ohne die Erweiterung keine der Adressen', async () => {
  const { chat, state } = computer()
  state.on = false
  const { call, follow } = await pairedDevice(chat, cleanups)
  expect((await follow()).headers['x-minimap-inbox']).toBe('false')
  for (const path of ['/inbox', '/inbox-chat/' + chatId, '/agents', `/agent/${project}/reviewer`])
    expect((await call(path)).status).toBe(404)
})

it('sucht im gewählten Projekt mit dem dekodierten und gekürzten Suchtext', async () => {
  const { chat, inbox } = computer()
  const { call } = await pairedDevice(chat, cleanups)
  const term = 'Entwürfe / Prüfung'
  const path = '/inbox-search/' + project + '/'
  expect((await call(path + encodeURIComponent('  ' + term + '  '))).status).toBe(200)
  expect(inbox.list).toHaveBeenCalledExactlyOnceWith({ project, term })
  expect((await call(path + 'a'.repeat(160))).status).toBe(200)
})

it('überspringt die Suche bei fehlendem Projekt oder ungültigem Suchtext', async () => {
  const { chat, inbox } = computer()
  const { call } = await pairedDevice(chat, cleanups)
  for (const suffix of [
    '/frage',
    'projekt/frage',
    project,
    project + '/%20',
    project + '/a/b',
    project + '/' + 'a'.repeat(161)
  ]) {
    expect((await call('/inbox-search/' + suffix)).status, suffix).toBe(400)
  }
  expect(inbox.list).not.toHaveBeenCalled()
})

it('liefert für Fotos nur Hashes und nur aktuell sichtbare Bilder auf Nachfrage', async () => {
  const { chat, inbox, agents, state } = computer()
  const { call } = await pairedDevice(chat, cleanups)
  const avatar = jpegAvatar
  const hash = createHash('sha256').update(avatar).digest('hex')
  const contact = { address: 'agent:reviewer', name: 'Reviewer', avatar }
  const contacts = [contact, { ...contact, address: 'agent:two', avatar: 'echo' }]
  inbox.list.mockResolvedValue({ projects: [{ id: project, name: 'P', contacts, resting: [contact] }], rows: [] })
  inbox.read.mockResolvedValue({
    row: { id: chatId, title: 'T', agents: [], excerpt: '', project: 'P', quietMs: 1 },
    messages: [],
    earlier: 0,
    orders: [],
    contacts
  })
  const fields = { ...editableProfile(), name: contact.name, avatar }
  const agent = { ...fields, provider: 'codex' as const, id: 'reviewer' }
  agents.list.mockResolvedValue([{ id: project, name: 'P', team: { agents: [agent], templates: [], broken: [] } }])
  agents.read.mockResolvedValue({ version: 'v1', fields })
  for (const path of [
    '/inbox',
    '/inbox-search/' + project + '/test',
    '/inbox-chat/' + chatId,
    '/agents',
    '/agent/' + project + '/reviewer'
  ]) {
    const { data } = await call(path)
    expect(data).toContain(hash)
    expect(data).not.toContain(avatar)
  }
  expect((await call('/inbox')).data).toContain('echo')
  const path = '/avatars/inbox/' + hash
  expect(await call(path)).toEqual({ status: 200, data: JSON.stringify({ [hash]: avatar }) })
  expect((await call('/avatars/agents/' + hash)).data).toBe(JSON.stringify({ [hash]: avatar }))
  agents.list.mockResolvedValue([])
  expect((await call('/avatars/agents/' + hash)).data).toBe('{}')
  expect((await call('/avatars/inbox/invalid')).status).toBe(400)
  const full = '/avatars/inbox/' + Array<string>(64).fill(hash).join(',')
  expect((await call(full)).status).toBe(200)
  expect((await call(full + ',' + hash)).status).toBe(400)
  inbox.list.mockResolvedValue({ projects: [], rows: [] })
  expect((await call(path)).data).toBe('{}')
  state.on = false
  expect((await call(path)).status).toBe(404)
})
