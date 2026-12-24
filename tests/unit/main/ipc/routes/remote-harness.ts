/** Ein Rechner mit offenen und geschlossenen Projekten und die Route seines lokalen Servers, für Tests der Handyseite. */
import { afterEach, vi } from 'vitest'
import type { RemoteChat } from '@src/main/ports/remote-control'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import type { RemoteRow, RemoteView } from '@src/shared/remote'
import type { HistoryEntry, Session } from '@src/shared/session'
import type { NativeFolders } from '@src/main/ports/native-folders'
import { sid } from '@tests/fakes/session-id'
import { pairedDevice } from '../../adapters/remote-control/paired-device'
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
export async function computer(mode: 'complete' | 'question' = 'complete', folders?: NativeFolders) {
  const host = vi.fn(async (_chat: RemoteChat) => ({
    url: '',
    code: 'test',
    remembered: () => false,
    forget: async () => {},
    dispose: () => {}
  }))
  const parts = setup(mode, undefined, undefined, undefined, undefined, folders, undefined, undefined, host)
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
  const { call, devices } = await pairedDevice(chat, cleanups, { control: true, start: true })
  return {
    /** Entzieht dem Gerät den Zugang. */
    remove: () => devices.manage(devices.devices()[0]!.id),
    get: (path: string) => call(path),
    rows: async (): Promise<RemoteRow[]> => JSON.parse((await call('/sessions')).data),
    read: async (id: string): Promise<RemoteView> => JSON.parse((await call('/chat/' + id)).data),
    post: async (path: '/prompt' | '/action' | '/start', body: object) => (await call(path, body)).status
  }
}
