/** „Mehr zum Chat“ an echten Chats: Aktivität (remote-control/242) und erstellte Seiten (255) nach Neustart und am Zweig. */
import { expect, it, vi } from 'vitest'
import type { RemoteSources } from '@src/main/device-sessions'
import type { RemotePageRow } from '@src/shared/remote/page-row'
import type { SessionId } from '@src/shared/brands'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { root, shared, startable } from './computer'

/** Ein Rechner über `data`; ein zweiter über denselben Daten ist derselbe nach einem Neustart. */
async function machine(data = nativeAppData(), made: { id: string; session: SessionId }[] = []) {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const agentPages: RemoteSources['agentPages'] = () => ({
    list: async () => {
      const kept = { purpose: 'report' as const, createdAt: 1, changedAt: 1, revised: false, savedAt: [1] }
      return { value: { access: 'on', gone: [], pages: made.map((page) => ({ ...kept, title: page.id, ...page })) } }
    },
    read: async () => ({ reason: 'missing' }),
    file: async () => ({ reason: 'missing' }),
    allow: async () => ({ reason: 'unsaved' })
  })
  const { chat, sessions, windows, a, b } = await shared({ provider, data, sources: { agentPages } })
  const project = (await chat.starts.projects()).find(({ name }) => name === 'A')!.id
  const order = { project, provider: 'fake', model: 'm', effort: null, profile: 'ask-first', folder: 'main' } as const
  /** Der laufende Auftrag. */
  const latest = () => start.mock.lastCall![0]
  const tool = (actionId: string, status: string) =>
    provider.report(latest().sessionId, {
      ...{ kind: 'tool', runId: latest().runId },
      tool: { actionId, action: 'command', target: 'ls', status, provenance: 'provider' }
    })
  const end = () => provider.report(latest().sessionId, { kind: 'completed', runId: latest().runId })
  const begin = async (part: object = {}) => {
    const started = await chat.starts.start(
      { ...order, request: crypto.randomUUID(), prompt: 'Baue', ...part },
      () => true
    )
    if ('reason' in started) throw Error(started.reason)
    return { id: started.row.id, session: latest().sessionId }
  }
  const send = async (id: string) => chat.send(id, 'Weiter', (await chat.read(id))!.sequence)
  const commands = async (id: string) => (await chat.abouts.readAtOnce(id))?.activity?.tools.command
  const pages = async (id: string) =>
    ((await chat.abouts.readAtOnce(id))?.pages ?? []).map(({ id: page }: RemotePageRow) => page)
  const close = () => windows.splice(0, windows.length, ...windows.filter((window) => window !== a && window !== b))
  return { ...{ data, made, chat, sessions, close }, tool, end, begin, send, commands, pages }
}

it('zählt jeden Aufruf einmal: während er läuft, nach seinem Ende, nach einem Neustart und nach dem Fortsetzen', async () => {
  const first = await machine()
  const { id } = await first.begin()
  first.tool('1', 'running')
  expect(await first.commands(id)).toBe(1)
  first.tool('1', 'completed')
  first.tool('2', 'running')
  expect(await first.commands(id)).toBe(2)
  // Der zweite lief noch, als die App endete.
  const again = await machine(first.data)
  const row = (await again.chat.list()).find(({ title }) => title === 'Baue')!
  expect(await again.commands(row.id)).toBe(2)
  await vi.waitFor(async () => expect(await again.send(row.id)).toEqual({ value: true }))
  expect(await again.commands(row.id)).toBe(2)
  // Ein Anbieter zählt in jedem Auftrag wieder von vorn.
  again.tool('1', 'running')
  again.tool('1', 'completed')
  expect(await again.commands(row.id)).toBe(3)
})

it('zählt und nennt an einem Zweig nur Eigenes, am Vorgänger nichts vom Zweig', async () => {
  const { begin, tool, end, made, commands, pages, chat } = await machine()
  const idea = await begin()
  for (const call of ['1', '2', '3']) tool(call, 'completed')
  end()
  const branch = await begin({ folder: 'branch', prompt: 'Und DATEV?', branches: [{ session: idea.id }] })
  expect((await chat.read(branch.id))?.history?.own).toBeGreaterThan(0)
  expect(await commands(branch.id)).toBe(0)
  tool('1', 'completed')
  made.push({ id: 'bericht', session: idea.session }, { id: 'konten', session: branch.session })
  expect([await commands(idea.id), await commands(branch.id)]).toEqual([3, 1])
  expect([await pages(idea.id), await pages(branch.id)]).toEqual([['bericht'], ['konten']])
})

it('nennt die Seiten auch nach Ende, Neustart, Archiv und Rückkehr; nicht, solange das Projekt zu ist', async () => {
  const first = await machine()
  const { id, session } = await first.begin()
  first.made.push({ id: 'stand', session }, { id: 'plan', session })
  first.end()
  expect(await first.pages(id)).toEqual(['stand', 'plan'])
  const again = await machine(first.data, first.made)
  const row = async () => (await again.chat.list()).find(({ title }) => title === 'Baue')
  const { id: later } = (await row())!
  expect(await again.pages(later)).toEqual(['stand', 'plan'])
  expect(await again.chat.act({ id: later, sequence: 0, decision: 'archive' }, () => true)).toEqual({ value: true })
  expect(await row()).toBeUndefined()
  // Wiederherstellen geht nur am Rechner.
  expect(again.sessions.unarchive(root, session)).toEqual({ value: true })
  expect(await again.pages((await row())!.id)).toEqual(['stand', 'plan'])
  again.close()
  expect(await again.pages(later)).toEqual([])
})
