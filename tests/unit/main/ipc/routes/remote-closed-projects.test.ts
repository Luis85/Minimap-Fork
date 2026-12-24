/**
 * Sessions aus Projekten ohne offenes Fenster (remote-control/08): Das Handy sieht sie, der Rechner nimmt für sie nichts
 * an, auch nicht über die Route mit gültigem Zugang und allen Rechten.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RemoteChat } from '@src/main/ports/remote-control'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import type { RemoteRow, RemoteView } from '@src/shared/remote'
import type { Session } from '@src/shared/session'
import { sid } from '@tests/fakes/session-id'
import { pairedDevice } from '../../adapters/remote-control/paired-device'
import { setup } from './native-harness'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

const inTerminal = (id: string, part: Partial<Session> = {}): Session => ({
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

/** Ein Rechner mit den Projekten `/root` (Fenster a und b) und `/other` (Fenster other). */
async function computer(mode: 'complete' | 'question' = 'complete') {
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
  const isOpen = () => windows.includes(other)
  sources.list.environmentList = async (root) => ({ revision: 1, sessions: root === '/other' ? rows : [] })
  sources.list.runningElsewhere = async () =>
    isOpen() ? [] : rows.map((session) => ({ project: absolutePath('/other'), session }))
  const draft = await open()
  await call(native.snapshot, draft.sessionId, a)
  await call(native.start, draft, a)
  await call(native.remote, { enabled: true }, a)
  return { ...parts, rows, chat: host.mock.calls[0]![0] }
}

/** Die Route des lokalen Servers mit einem gekoppelten Gerät, das alles darf. */
async function route(chat: RemoteChat) {
  const { call } = await pairedDevice(chat, cleanups, { control: true, start: true })
  return {
    rows: async (): Promise<RemoteRow[]> => JSON.parse((await call('/sessions')).data),
    read: async (id: string): Promise<RemoteView> => JSON.parse((await call('/chat/' + id)).data),
    post: async (path: '/prompt' | '/action', body: object) => (await call(path, body)).status
  }
}

const answers = [
  { decision: 'interrupt' },
  { decision: 'approve' },
  { decision: 'deny' },
  { decision: 'reply', text: 'Ja' }
]
const inputs = [
  { decision: 'key', key: 'enter' },
  { decision: 'key', key: 'interrupt' },
  { decision: 'type', text: 'ls' }
]

describe('die Route mit gültigem Zugang und allen Rechten', () => {
  it.each([...answers, ...inputs])('lehnt in einem Chat ohne Fenster ab: %o', async (action) => {
    const { chat, windows, provider } = await computer('question')
    const answer = vi.spyOn(provider, 'answer')
    const phone = await route(chat)
    const [{ id }] = (await phone.rows()) as [RemoteRow]
    const { sequence, requests } = await phone.read(id)
    const { requestId, actionId, runId } = requests![0]!
    const pages = windows.splice(0, 2)
    const target = { id, sequence, ...action }
    const sent =
      action.decision === 'interrupt'
        ? { ...target, runId }
        : 'key' in action || action.decision === 'type'
          ? target
          : { ...target, requestId, actionId, runId }
    // Vor und nach dem neuen Lesen der Liste.
    expect(await phone.post('/action', sent)).toBe(409)
    expect(await phone.rows()).toMatchObject([{ id, closed: true }])
    expect(await phone.post('/action', sent)).toBe(409)
    const closed = await phone.read(id)
    expect(closed.requests ?? closed.runId).toBeUndefined()
    expect(answer).not.toHaveBeenCalled()
    if (action.decision !== 'reply') return
    // Dieselbe Antwort geht, sobald das Projekt wieder offen ist: Nur das Fenster fehlte.
    windows.push(...pages)
    expect((await phone.read(id)).closed).toBeUndefined()
    expect(await phone.post('/action', sent)).toBe(204)
  })

  it('nimmt für einen Chat ohne Fenster keinen Auftrag an', async () => {
    const { chat, windows, provider } = await computer()
    const phone = await route(chat)
    const [{ id }] = (await phone.rows()) as [RemoteRow]
    const { sequence, writable } = await phone.read(id)
    expect(writable).toBe(true)
    const start = vi.spyOn(provider, 'start')
    const pages = windows.splice(0, 2)
    const prompt = { id, sequence, prompt: 'Weiter' }
    expect(await phone.post('/prompt', prompt)).toBe(409)
    expect(await phone.read(id)).toMatchObject({ closed: true, writable: false, turns: [{ prompt: 'Test' }] })
    expect(await phone.post('/prompt', prompt)).toBe(409)
    expect(start).not.toHaveBeenCalled()
    windows.push(...pages)
    await phone.rows()
    expect(await phone.post('/prompt', prompt)).toBe(204)
  })

  it.each(inputs)('sendet einem Terminal ohne Fenster nichts: %o', async (action) => {
    const { chat, windows, other, sources, rows } = await computer()
    const write = vi.fn(() => true)
    const line = '─'.repeat(30)
    const screen = { rows: [line, '❯ ', line].map((text) => ({ text, solid: text })), cursorRow: 1, cursorColumn: 2 }
    Object.assign(sources.terminals, {
      terminalOwner: () => other,
      terminalForInput: () => ({ screen: async () => screen, write }),
      isChanging: () => false,
      beginPrompt: () => true,
      endPrompt: () => {}
    })
    sources.list.listedNow = async () => ({ location: 'background', status: 'free' })
    rows.push(inTerminal('a'))
    const phone = await route(chat)
    const { id } = (await phone.rows()).find((row) => row.kind === 'terminal')!
    const { sequence, writable } = await phone.read(id)
    expect(writable).toBe(true)
    windows.splice(windows.indexOf(other), 1)
    expect(await phone.post('/action', { id, sequence, ...action })).toBe(409)
    const view = await phone.read(id)
    expect(view).toMatchObject({ closed: true, writable: false, turns: [{ prompt: '', answer: 'Eins\nZwei' }] })
    expect(view.terminal).toBeUndefined()
    for (const version of [sequence, view.sequence]) {
      expect(await phone.post('/action', { id, sequence: version, ...action })).toBe(409)
      expect(await phone.post('/prompt', { id, sequence: version, prompt: 'Weiter' })).toBe(409)
    }
    expect(write).not.toHaveBeenCalled()
    windows.push(other)
    const again = await phone.read(id)
    expect(await phone.post('/action', { id, sequence: again.sequence, ...action })).toBe(204)
    expect(write).toHaveBeenCalledOnce()
  })
})

describe('die Liste', () => {
  it('nennt Projekt, Ort, Grund und Alter, was wartet zuerst und dann die jüngste Aktivität, ohne Pfade', async () => {
    const { chat, windows, other, sources, rows } = await computer()
    sources.recentEnvironments = () => [{ path: '/other', name: 'Laden' }]
    rows.push(
      inTerminal('alt', { status: 'running', location: 'background' }),
      inTerminal('neu', { status: 'running', location: 'terminal', lastActivity: Date.now() - 60_000 }),
      inTerminal('wartet', {
        status: 'needs-you',
        location: 'terminal',
        hostApp: 'vscode',
        waitingFor: 'input needed'
      }),
      inTerminal('beendet', { status: 'ended', location: 'nowhere' }),
      inTerminal('archiviert', { archived: true })
    )
    windows.splice(windows.indexOf(other), 1)
    const list = await chat.list()
    expect(list.filter((row) => row.kind === 'terminal')).toMatchObject([
      { title: 'wartet', project: 'Laden', place: 'vscode', waitingFor: 'input needed', closed: true },
      { title: 'neu', place: 'external', closed: true },
      { title: 'alt', place: 'background', closed: true }
    ])
    expect(list.find((row) => row.title === 'neu')?.quietMs).toBeGreaterThanOrEqual(60_000)
    expect(list.find((row) => row.kind === 'native')).toMatchObject({ place: 'chat', project: 'A' })
    expect(JSON.stringify(list)).not.toContain('/other')
  })

  it('zeigt eine Session in zwei verschachtelten Projekten nur einmal, im Fenster, das sie angehängt hat', async () => {
    const { chat, a, sources, windows, other } = await computer()
    const shared = inTerminal('a', { cwd: '/root/other' })
    const nested = { path: absolutePath('/root/other'), name: 'innen' }
    const outer = { path: absolutePath('/root'), name: 'außen' }
    sources.registry.environmentPages = () =>
      windows.map((page) => ({ page, environment: page === other ? nested : outer }))
    sources.list.environmentList = async () => ({ revision: 1, sessions: [shared] })
    sources.list.runningElsewhere = async () => [{ project: absolutePath('/root'), session: shared }]
    const projects = async () => (await chat.list()).filter((row) => row.kind === 'terminal').map((row) => row.project)
    expect(await projects()).toEqual(['innen'])
    sources.terminals.terminalOwner = () => a
    expect(await projects()).toEqual(['außen'])
  })

  it('behält die Kennung und bleibt lesbar, wenn das Projekt auf- und zugeht; eine beendete Session fehlt', async () => {
    const { chat, windows, other, rows } = await computer()
    rows.push(inTerminal('a', { location: 'terminal' }))
    windows.splice(windows.indexOf(other), 1)
    const { id } = (await chat.list()).find((row) => row.closed)!
    windows.push(other)
    expect((await chat.read(id))?.closed).toBeUndefined()
    expect((await chat.list()).map((row) => row.id)).toContain(id)
    windows.splice(windows.indexOf(other), 1)
    expect((await chat.read(id))?.closed).toBe(true)
    rows.length = 0
    expect(await chat.read(id)).toBeUndefined()
  })
})
