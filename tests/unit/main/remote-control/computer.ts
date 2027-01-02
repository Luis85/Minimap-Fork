/** Ein Rechner, dessen Freigabe läuft, und die Route seines lokalen Servers, für Tests der Fernsteuerung. */
import { afterEach, vi } from 'vitest'
import type { RemoteChat, RemoteControl } from '@src/main/ports/remote-control'
import { remoteShares } from '@src/main/remote-control'
import { shareSources, type RemoteSources } from '@src/main/device-sessions'
import { startNative } from '@src/main/sessions'
import type { ContextGate } from '@src/main/work-contexts'
import { absolutePath } from '@src/shared/brands'
import type { RemoteRow, RemoteView } from '@src/shared/remote'
import type { HistoryEntry, Session } from '@src/shared/session'
import type { NativeCapabilities } from '@src/shared/sessions/native-provider'
import { fakeRemoteShare } from '@tests/fakes/remote-share'
import { sid } from '@tests/fakes/session-id'
import { directDevice, pairedDevice } from '../adapters/remote-control/paired-device'
import { nativeComputer, type NativeComputer } from './native-computer'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

export const root = absolutePath('/root')

const features = { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed' } as const
/** Ein Anbieter, mit dem das Handy eine Session beginnen kann. */
export const startable: NativeCapabilities = {
  version: '1',
  models: [{ id: 'm', efforts: [], defaultEffort: null }],
  profiles: ['read-only', 'approval'],
  features: { ...features, 'command-approval': 'confirmed' }
}

/** Ein Rechner, der seine Freigabe noch nicht begonnen hat; `sources` ersetzt einzelne Quellen. */
export function shareable({
  sources: own,
  context,
  ...options
}: NativeComputer & { sources?: Partial<RemoteSources>; context?: ContextGate } = {}) {
  const parts = nativeComputer(options)
  const { sessions, sources, stock } = parts
  const server = fakeRemoteShare()
  const host = vi.fn<RemoteControl>(async () => server)
  const made = shareSources(sessions, Object.assign(sources, { host }, own), context)
  const all = remoteShares(made)
  /** Die Freigabe, wie ein Fenster sie ändert: Geräte über das Tor. */
  const shares = {
    change: (settings: Parameters<typeof all.change>[0]) => all.change(settings, stock.admin),
    launch: all.launch,
    dispose: all.dispose,
    join: all.join,
    leave: all.leave
  }
  /** Ein leerer Chat in `/root` und sein erster Auftrag, wie aus einem Fenster. */
  async function open(prompt = 'Test', profile: 'read-only' | 'approval' = 'read-only') {
    const opened = await sessions.open(root, undefined, parts.provider.id)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const found = sessions.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    const options = { model: 'm', effort: null, profile }
    const draft = { sessionId, commandId: 'one', options, references: [], prompt }
    return { sessionId, start: () => startNative(found.value, draft, { current: () => true }) }
  }
  return { ...parts, server, host, shares, open, wakesOf: made.wakesOf, answers: made.answers }
}

/** Ein Rechner mit laufender Freigabe; `chat` ist, was sein Server dem Handy anbietet. */
export async function shared(options: Parameters<typeof shareable>[0] = {}) {
  const parts = shareable(options)
  await parts.stock.devices.start()
  await parts.shares.change({ enabled: true })
  const chat = await directDevice(parts.host.mock.calls[0]![0], parts.stock)
  return { ...parts, chat }
}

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

/** Dazu ein Chat in `/root` mit einem Auftrag und Sessions der CLI in `/other`. */
export async function computer(options: Parameters<typeof shareable>[0] = {}) {
  const parts = await shared({ mode: 'complete', ...options })
  const { windows, other, sources, open } = parts
  /** Die Sessions der CLI in `/other`: ohne Fenster kommen sie aus dem Stand des Rechners. */
  const rows: Session[] = []
  /** Die Transkripte nach der ID der Session. */
  const transcripts = new Map<string, HistoryEntry[]>()
  const isOpen = () => windows.includes(other)
  sources.list.environmentList = async (path) => ({ revision: 1, sessions: path === '/other' ? rows : [] })
  sources.list.runningElsewhere = async () =>
    isOpen() ? [] : rows.map((session) => ({ project: absolutePath('/other'), session }))
  const sessionHistory = vi.fn<typeof sources.list.sessionHistory>(async (id, authorize) => {
    if (authorize && !(await authorize())) return { reason: 'denied' }
    const value = transcripts.get(id)
    return value ? { value } : { reason: 'missing' }
  })
  sources.list.sessionHistory = sessionHistory
  await (await open()).start()
  return { ...parts, rows, transcripts, sessionHistory }
}

/** Die Route des lokalen Servers mit einem gekoppelten Gerät, das alles darf. */
export async function route(chat: RemoteChat) {
  const { call, devices, id } = await pairedDevice(chat, cleanups, { control: true, start: true })
  return {
    /** Entzieht dem Gerät den Zugang. */
    remove: () => devices.revoke(id),
    get: (path: string) => call(path),
    rows: async (): Promise<RemoteRow[]> => JSON.parse((await call('/sessions')).data),
    read: async (id: string): Promise<RemoteView> => JSON.parse((await call('/chat/' + id)).data),
    post: async (path: '/prompt' | '/action' | '/start' | '/seen', body: object) => (await call(path, body)).status
  }
}
