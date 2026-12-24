/** Ein Rechner mit offenen und geschlossenen Projekten und die Route seines lokalen Servers, für Tests der Handyseite. */
import { mkdtemp, rm } from 'node:fs/promises'
import { request } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, vi } from 'vitest'
import { listen } from '@src/main/adapters/remote-control'
import { identity, pairing } from '@src/main/adapters/remote-control/identity'
import type { RemoteChat } from '@src/main/ports/remote-control'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import type { RemoteRow, RemoteView } from '@src/shared/remote'
import type { HistoryEntry, Session } from '@src/shared/session'
import { sid } from '@tests/fakes/session-id'
import { setup } from './native-harness'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

export const inTerminal = (id: string, part: Partial<Session> = {}): Session => ({
  id: sid(id),
  cwd: '/other',
  title: id,
  archived: false,
  lastActivity: 1,
  status: 'free',
  location: 'app',
  recentMessages: ['Eins', 'Zwei'],
  ...part
})

/** Ein Verlauf aus Nachrichten des Agenten. */
export const said = (...texts: string[]): HistoryEntry[] =>
  texts.map((text) => ({ kind: 'message', role: 'assistant', text }))

/** Ein Rechner mit den Projekten `/root` (Fenster a und b) und `/other` (Fenster other). */
export async function computer(mode: 'complete' | 'question' = 'complete') {
  const host = vi.fn(async (_chat: RemoteChat) => ({
    url: '',
    code: 'test',
    remembered: () => false,
    forget: async () => {},
    dispose: () => {}
  }))
  const parts = setup(mode, undefined, undefined, undefined, undefined, undefined, undefined, undefined, host)
  const { windows, other, sources, call, a, open } = parts
  /** Die Sessions der CLI in `/other`: ohne Fenster kommen sie aus dem Stand des Rechners. */
  const rows: Session[] = []
  /** Die Transkripte nach der ID der Session. */
  const transcripts = new Map<string, HistoryEntry[]>()
  const isOpen = () => windows.includes(other)
  sources.list.environmentList = async (root) => ({ revision: 1, sessions: root === '/other' ? rows : [] })
  sources.list.runningElsewhere = async () =>
    isOpen() ? [] : rows.map((session) => ({ project: absolutePath('/other'), session }))
  const sessionHistory = vi.fn<typeof sources.list.sessionHistory>(async (id, authorize) => {
    await authorize?.()
    return transcripts.get(id) ?? []
  })
  sources.list.sessionHistory = sessionHistory
  const draft = await open()
  await call(native.snapshot, draft.sessionId, a)
  await call(native.start, draft, a)
  await call(native.remote, { enabled: true }, a)
  return { ...parts, rows, transcripts, sessionHistory, chat: host.mock.calls[0]![0] }
}

/** Die Route des lokalen Servers mit einem gekoppelten Gerät, das alles darf. */
export async function route(chat: RemoteChat) {
  const folder = await mkdtemp(join(tmpdir(), 'minimap-closed-'))
  cleanups.push(() => rm(folder, { recursive: true, force: true }))
  const devices = await pairing(folder, chat.id)
  const keys = await identity(folder, ['127.0.0.1'])
  if (!keys) throw Error()
  const server = await listen(chat, keys, devices, { page: new Map() }, 0)
  if ('reason' in server) throw Error()
  cleanups.push(() => server.dispose())
  const { url } = server
  function call(path: string, token: string, body?: object) {
    return new Promise<{ status: number | undefined; data: string }>((resolve, reject) => {
      const text = body && JSON.stringify(body)
      const headers = {
        Origin: url,
        Authorization: 'Bearer ' + token,
        ...(text && { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) })
      }
      const method = path === '/pair' || text ? 'POST' : 'GET'
      const sent = request(url + path, { method, ca: keys?.cert, headers }, (response) => {
        let data = ''
        response.on('data', (chunk) => (data += chunk))
        response.on('end', () => resolve({ status: response.statusCode, data }))
      })
      sent.on('error', reject)
      sent.end(text)
    })
  }
  const token = (await call('/pair', server.code)).data
  await devices.manage(devices.devices()[0]!.id, true)
  return {
    /** Entzieht dem Gerät den Zugang. */
    remove: () => devices.manage(devices.devices()[0]!.id),
    get: (path: string) => call(path, token),
    rows: async (): Promise<RemoteRow[]> => JSON.parse((await call('/sessions', token)).data),
    read: async (id: string): Promise<RemoteView> => JSON.parse((await call('/chat/' + id, token)).data),
    post: async (path: '/prompt' | '/action', body: object) => (await call(path, token, body)).status
  }
}
