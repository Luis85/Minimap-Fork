/**
 * App und `minimap serve --remote` antworten gleich (remote-control/369): dieselben Aufträge eines Handys an einen Rechner
 * mit Fenster und an einen ohne. Welches Recht jeder Weg verlangt, prüft `server-contract.test.ts`.
 */
import { expect, it, vi } from 'vitest'
import type { RemoteSources } from '@src/main/device-sessions'
import { localOwner } from '@src/main/ports/connection'
import { absolutePath } from '@src/shared/brands'
import type { RemoteAction, RemoteStart } from '@src/shared/remote'
import { memoryLinks } from '@tests/fakes/chat-links'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { inTerminal, root, shared, startable } from './computer'

type Act = RemoteAction extends infer One ? (One extends RemoteAction ? Omit<One, 'id' | 'sequence'> : never) : never

async function phone(place: 'App' | 'Server') {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const folders = fakeNativeFolders()
  folders.claim = async (_root, key) => ({
    value: { path: absolutePath(key ?? root), key: key ?? root, dispose: () => {} }
  })
  const links = memoryLinks()
  const pages = { access: 'ask' as 'ask' | 'on' | 'off' }
  const agentPages: RemoteSources['agentPages'] = () => ({
    list: async () => ({ value: { access: pages.access, pages: [], gone: [] } }),
    read: async () => ({ reason: 'missing' }),
    file: async () => ({ reason: 'missing' }),
    allow: async ({ on }) => ({ value: { access: (pages.access = on ? 'on' : 'off') } })
  })
  const parts = await shared({ provider, folders, sources: { links, agentPages } })
  const { windows, other, sources, chat } = parts
  windows.splice(windows.indexOf(other), 1)
  if (place === 'Server') {
    windows.splice(0)
    Object.assign(sources, { openEnvironments: () => [root], ownerOf: () => localOwner(() => true) })
  }
  const [project] = await chat.starts.projects()
  const order: Omit<RemoteStart, 'request'> = {
    ...{ project: project!.id, provider: 'fake', model: 'm', effort: null, profile: 'ask-first', folder: 'main' },
    prompt: 'Was ist offen?'
  }
  return {
    ...{ parts, chat, links, project: project! },
    /** Die Session des letzten Laufs. */
    latest: () => start.mock.lastCall![0].sessionId,
    begin: (part: Partial<RemoteStart> = {}) =>
      chat.starts.start({ ...order, request: crypto.randomUUID(), ...part }, () => true),
    finish() {
      const { runId, sessionId } = start.mock.lastCall![0]
      provider.report(sessionId, { kind: 'completed', runId })
    },
    act: async (id: string, action: Act) =>
      chat.act({ id, sequence: (await chat.read(id))?.sequence ?? 0, ...action } as RemoteAction, () => true)
  }
}

/** Ein Tag am Handy; was der Rechner zu jedem Schritt sagt. */
async function day(place: 'App' | 'Server') {
  const { chat, project, begin, finish, act, links, latest } = await phone(place)
  const said: Record<string, unknown> = { projekte: await chat.starts.projects() }
  const first = await begin()
  said['Beginn'] = first
  if ('reason' in first) throw Error(first.reason)
  const { id } = first.row
  links.marks.save(latest(), [{ kind: 'branch', id: 'export', by: 'agent' } as never])
  said['nimmt eine Nachricht an'] = await chat.send(id, 'Und dann?', (await chat.read(id))!.sequence, () => true)
  finish()
  said['liest'] = await chat.read(id)
  said['benennt um'] = await act(id, { decision: 'rename', name: 'Plan' })
  said['Favorit'] = await chat.act({ id, decision: 'favorite', on: true }, () => true)
  said['erlaubt alles'] = await act(id, { decision: 'allow-all', on: true })
  said['täglich'] = await act(id, { decision: 'daily', on: { time: '08:00', text: 'Guten Morgen' } })
  said['täglich nicht mehr'] = await act(id, { decision: 'daily' })
  said['löst die Verknüpfung'] = await act(id, { decision: 'unlink', link: { kind: 'branch', id: 'export' } })
  const branch = await begin({ folder: 'branch', prompt: 'Anders gedacht', branches: [{ session: id }] })
  said['Zweig'] = branch
  said['Berichte'] = await chat.pages.list()
  said['erlaubt Berichte'] = await chat.pages.allow({ project: project.id, on: true }, () => true)
  said['Liste'] = await chat.list()
  if (!('reason' in branch)) said['Archiv'] = await act(branch.row.id, { decision: 'archive' })
  said['fremder Chat'] = await act(crypto.randomUUID(), { decision: 'archive' })
  return alike(said)
}

/** Kennungen und Zeiten sind je Rechner andere: Es zählt, welche gleich sind. Das Testfenster nennt sein Projekt „A“. */
function alike(said: object) {
  const ids = new Map<string, string>()
  const name = (id: string) => ids.get(id) ?? (ids.set(id, `Kennung ${ids.size + 1}`), ids.get(id)!)
  const text = JSON.stringify(said)
    .replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, name)
    .replace(/\b1\d{12}\b/g, '0')
    .replace(/"quietMs":\d+/g, '"quietMs":0')
    .replace(/"(name|project)":"A"/g, '"$1":"root"')
  return JSON.parse(text) as Record<string, unknown>
}

it('beantwortet am Server jeden Auftrag wie in der App', async () => {
  const app = await day('App')
  expect(await day('Server')).toEqual(app)
  // Gleich heißt nicht: beide lehnen ab.
  const refused = Object.entries(app).filter(([, answer]) => answer && typeof answer === 'object' && 'reason' in answer)
  expect(refused).toEqual([['fremder Chat', { reason: 'gone' }]])
})

it('zeigt ein Terminal am Server ohne Fenster nur zum Lesen', async () => {
  const { chat, parts } = await phone('Server')
  const { sources, a } = parts
  sources.list.environmentList = async () => ({ revision: 1, sessions: [inTerminal('eigene', { cwd: root })] })
  sources.terminals.terminalOwner = () => a
  const row = (await chat.list()).find(({ kind }) => kind !== 'native')
  const view = await chat.read(row!.id)
  expect(view?.writable).toBe(false)
  expect(await chat.send(row!.id, 'Hallo', view!.sequence, () => true)).toHaveProperty('reason')
})
