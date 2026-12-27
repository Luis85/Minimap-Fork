/**
 * Sessions aus Projekten ohne offenes Fenster (remote-control/08): Das Handy sieht sie, der Rechner nimmt für sie nichts
 * an, auch nicht über die Route mit gültigem Zugang und allen Rechten.
 */
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { RemoteRow } from '@src/shared/remote'
import { said } from '@tests/fakes/session-history'
import { computer, inTerminal, route } from './computer'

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
    const { chat, windows, provider } = await computer({ mode: 'question' })
    const answer = vi.spyOn(provider, 'answer')
    const phone = await route(chat)
    const [{ id, asks }] = (await phone.rows()) as [RemoteRow]
    const { sequence, requests } = await phone.read(id)
    expect(asks).toEqual({ kind: requests![0]!.kind, subject: requests![0]!.subject.split('\n', 1)[0] })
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
    const prompt = () => ({ request: crypto.randomUUID(), id, sequence, prompt: 'Weiter' })
    expect(await phone.post('/prompt', prompt())).toBe(409)
    expect(await phone.read(id)).toMatchObject({
      closed: true,
      writable: false,
      place: 'chat',
      history: { from: 0, entries: [{ role: 'user', text: 'Test' }, { role: 'assistant' }] }
    })
    expect(await phone.post('/prompt', prompt())).toBe(409)
    expect(start).not.toHaveBeenCalled()
    windows.push(...pages)
    await phone.rows()
    expect(await phone.post('/prompt', prompt())).toBe(204)
  })

  it('verliert einen Chat nicht, dessen Projekt aufgeht, während die Liste gelesen wird', async () => {
    const { chat, windows, sources } = await computer()
    const phone = await route(chat)
    const [{ id }] = (await phone.rows()) as [RemoteRow]
    const pages = windows.splice(0, 2)
    expect(await phone.rows()).toMatchObject([{ id, closed: true }])
    const { runningElsewhere } = sources.list
    // Nach den offenen Projekten und vor den übrigen: So trifft es ein, wenn die App neu startet.
    sources.list.runningElsewhere = async () => {
      windows.push(...pages.splice(0))
      return runningElsewhere()
    }
    const rows = await phone.rows()
    expect(rows.map((row) => row.id)).toEqual([id])
    expect(rows[0]?.closed).toBeUndefined()
    expect((await phone.read(id)).closed).toBeUndefined()
  })

  it.each(inputs)('sendet einem Terminal ohne Fenster nichts: %o', async (action) => {
    const { chat, windows, other, sources, rows, transcripts } = await computer()
    transcripts.set('a', said('Eins', 'Zwei'))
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
    sources.list.listedAfresh = (id) => sources.list.listedNow(id)
    rows.push(inTerminal('a'))
    const phone = await route(chat)
    const { id } = (await phone.rows()).find((row) => row.kind === 'terminal')!
    const { sequence, writable } = await phone.read(id)
    expect(writable).toBe(true)
    windows.splice(windows.indexOf(other), 1)
    expect(await phone.post('/action', { id, sequence, ...action })).toBe(409)
    const view = await phone.read(id)
    expect(view).toMatchObject({ closed: true, writable: false, history: { from: 0, entries: said('Eins', 'Zwei') } })
    expect(view.terminal).toBeUndefined()
    for (const version of [sequence, view.sequence]) {
      expect(await phone.post('/action', { id, sequence: version, ...action })).toBe(409)
      expect(
        await phone.post('/prompt', { request: crypto.randomUUID(), id, sequence: version, prompt: 'Weiter' })
      ).toBe(409)
    }
    expect(write).not.toHaveBeenCalled()
    windows.push(other)
    if ('key' in action && action.key === 'interrupt')
      sources.list.listedNow = async () => ({ location: 'background', status: 'running' })
    const again = await phone.read(id)
    expect(await phone.post('/action', { id, sequence: again.sequence, ...action })).toBe(204)
    expect(write).toHaveBeenCalledOnce()
  })
})

describe('die Liste', () => {
  it.each(['environmentList', 'runningElsewhere'] as const)(
    'ersetzt bei einem Ausfall von %s die Liste nicht und erhält die Kennung bis zum nächsten Abruf',
    async (source) => {
      const { chat, windows, other, sources, rows } = await computer()
      rows.push(inTerminal('a', { location: 'terminal' }))
      if (source === 'runningElsewhere') windows.splice(windows.indexOf(other), 1)
      const phone = await route(chat)
      const terminal = async () => (await phone.rows()).find((row) => row.kind === 'terminal')
      const first = await terminal()
      expect(first).toHaveProperty('title', 'a')
      const down = vi.spyOn(sources.list, source).mockRejectedValue(new Error('Quelle ausgefallen'))
      const reply = await phone.get('/sessions')
      down.mockRestore()
      expect.soft(reply).toEqual({ status: 503, data: '' })
      expect(await terminal()).toHaveProperty('id', first!.id)
    }
  )

  it('zeigt native Sessions auch bei ausgeschalteter CLI-Abfrage', async () => {
    const { chat, sources } = await computer()
    sources.list.environmentList = async () => ({ revision: 1, sessions: [], unavailable: true })
    expect(await chat.list()).toMatchObject([{ kind: 'native' }])
  })

  it('zeigt bei einem nicht lesbaren Konto die gelieferten Sessions der übrigen Konten', async () => {
    const { chat, sources } = await computer()
    sources.list.environmentList = async (path) => ({
      revision: 1,
      sessions: path === '/other' ? [inTerminal('a')] : [],
      unreadAccounts: ['Zweitkonto']
    })
    expect((await chat.list()).map((row) => row.kind)).toEqual(expect.arrayContaining(['native', 'terminal']))
  })

  it('nennt Projekt, Ort, Grund und Alter, was wartet zuerst und dann die jüngste Aktivität, ohne Pfade', async () => {
    const { chat, windows, other, sources, rows, clock } = await computer()
    sources.recentEnvironments = () => [{ path: absolutePath('/other'), name: 'Laden' }]
    rows.push(
      inTerminal('alt', { status: 'running', location: 'background' }),
      inTerminal('neu', { status: 'running', location: 'terminal', lastActivity: clock.now() - 60_000 }),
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
    expect(list.find((row) => row.title === 'neu')?.quietMs).toBe(60_000)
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
