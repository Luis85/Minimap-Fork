/** Angaben zu einem Chat fürs Handy (remote-control/221): Kontingent seines Kontos, Verbrauch, Ort; nie Pfade oder Konten. */
import * as v from 'valibot'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createQuotaService } from '@src/main/providers/quota'
import { remoteAbouts } from '@src/main/device-sessions/about'
import { absolutePath } from '@src/shared/brands'
import { linkedPath, remoteAbout } from '@src/shared/remote/about'
import type { RemotePageRow } from '@src/shared/remote/page-row'
import type { QuotaWindow } from '@src/shared/provider-quota'
import { targets } from '@src/shared/provider-settings'
import { instanceId } from '@src/shared/sessions/provider-target'
import { memoryLinks } from '@tests/fakes/chat-links'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { computer, inTerminal } from './computer'
import { pairedDevice } from '../adapters/remote-control/paired-device'

const FURTHER = 'claude:0b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const at = Date.now()
const used = (percent: number, part: Partial<QuotaWindow> = {}): QuotaWindow => ({
  ...{ minutes: 300, used: percent, resetsAt: at + 3_600_000, reportedAt: at },
  ...part
})
const id = (value: string) => v.parse(instanceId, value)
const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup()
})

/** Zwei Konten von Claude, die Verschiedenes melden. */
function accounts(read = { first: async () => [used(10)], further: async () => [used(90)] }) {
  const service = createQuotaService(
    [
      { id: 'claude', read: read.first },
      { id: FURTHER, read: read.further }
    ],
    () => true,
    () => [id('claude'), id(FURTHER)],
    () => []
  )
  cleanups.push(() => service.dispose())
  return service
}

describe('das Kontingent', () => {
  it('ist das des Kontos, mit dem der Chat läuft, ohne Summe über die Konten', async () => {
    const quota = accounts()
    const { chat, rows } = await computer({ sources: { quota: quota.ofChat } })
    rows.push(inTerminal('erstes'), inTerminal('weiteres', { account: FURTHER }))
    const list = await chat.list()
    const about = (title: string) => chat.abouts.read(list.find((row) => row.title === title)!.id)
    expect((await about('erstes'))?.quota.map((one) => one.used)).toEqual([10])
    expect((await about('weiteres'))?.quota.map((one) => one.used)).toEqual([90])
  })

  it('kommt sofort mit dem letzten Stand und behält ihn mit seinem Alter, wenn das Lesen scheitert', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    cleanups.push(() => vi.useRealTimers())
    const first = vi.fn(async () => [used(10, { resetsAt: null })])
    const quota = accounts({ first, further: async () => [] })
    const account = { instance: 'claude', native: false }
    expect(quota.ofChat.known(account).windows).toEqual([])
    await quota.ofChat.renew(account)
    first.mockRejectedValue(new Error('CLI fehlt'))
    vi.setSystemTime(Date.now() + 10 * 60_000)
    await quota.ofChat.renew(account)
    expect(first).toHaveBeenCalledTimes(2)
    expect(quota.ofChat.known(account).windows).toEqual([used(10, { resetsAt: null })])
    // Ein Fenster, das inzwischen zurückgesetzt ist, sagt nichts mehr.
    first.mockResolvedValue([used(50, { resetsAt: Date.now() + 1000 })])
    vi.setSystemTime(Date.now() + 10 * 60_000)
    await quota.ofChat.renew(account)
    expect(quota.ofChat.known(account).windows).toEqual([])
  })

  it('nennt dieselben Zahlen wie die Anzeige am Rechner', async () => {
    const quota = accounts()
    const shown = await quota.read(id('claude'), 'cached')
    expect(quota.ofChat.known({ instance: 'claude', native: true }).windows).toEqual(shown.windows)
  })

  it('nimmt für einen Chat mit eigener Anmeldung nur seine Meldungen, nie die der CLI', async () => {
    const codex = targets.chat.instanceId
    const read = vi.fn(async () => [used(70)])
    const quota = createQuotaService(
      [{ id: codex, read }],
      () => true,
      () => [codex],
      () => [used(100)],
      () => undefined,
      (one) => one === codex
    )
    cleanups.push(() => quota.dispose())
    await quota.ofChat.renew({ instance: codex, native: true })
    expect(read).not.toHaveBeenCalled()
    const own = quota.ofChat.known({ instance: codex, native: true })
    expect(own.windows.map((one) => one.used)).toEqual([100])
    expect(own.limit).toEqual({ until: at + 3_600_000 })
    await quota.ofChat.renew({ instance: codex, native: false })
    expect(quota.ofChat.known({ instance: codex, native: false }).windows.map((one) => one.used)).toEqual([70])
  })
})

it('nennt Verbrauch, Modell, Berechtigung und Ort eines nativen Chats; Ungemeldetes fehlt', async () => {
  const { chat, sessions, provider } = await computer({ sources: { branchOf: async () => 'feature/csv' } })
  const [row] = await chat.list()
  const about = await chat.abouts.readAtOnce(row!.id)
  expect(about).toMatchObject({
    ...{ quota: [], model: 'm', profile: 'read-only', project: 'A', branch: 'feature/csv', folder: 'main' },
    usage: { runs: 1 }
  })
  expect(about?.usage).not.toHaveProperty('inputTokens')
  expect(about?.usage).not.toHaveProperty('costUSD')
  expect([sessions, provider]).toHaveLength(2)
})

/** Die Angaben zu einem Chat dieses Anbieters mit diesen Läufen. */
async function aboutAfter(providerId: string, reports: readonly object[], pages: RemotePageRow[] = [], open = true) {
  const history = reports.map((report, sequence) => ({
    ...{ commandId: `lauf-${sequence}`, prompt: 'Weiter' },
    events: [{ kind: 'usage', runId: 'r', sessionId: 's', sequence, inputTokens: 10, outputTokens: 5, ...report }]
  }))
  const snapshot = { providerId, phase: 'free', lastRun: null }
  const target = {
    open,
    session: { kind: 'native', cwd: '/root', providerId },
    environment: { name: 'A', path: '/root' }
  }
  const abouts = remoteAbouts({
    sources: {},
    targetOf: () => target as never,
    links: { of: async () => undefined, ofEach: async () => undefined, look: async () => undefined },
    named: async () => undefined,
    chatsOf: () => [],
    sessions: { relations: () => ({ value: [] }) },
    agents: {} as never,
    pagesOf: async () => pages,
    workOf: async () => undefined,
    chatAt: () => ({ snapshot, entry: { conversation: { snapshot, history } } }) as never,
    current: () => true,
    now: () => at
  })
  return abouts.readAtOnce('chat')
}
const none = async () => undefined
const noAbouts = { readAtOnce: none, read: none, linked: none, ofAgent: none }
const usageAfter = async (...given: Parameters<typeof aboutAfter>) => (await aboutAfter(...given))?.usage

it('nennt, was sein Agent angelegt hat, nur solange sein Projekt offen ist (remote-control/255)', async () => {
  const page = { id: 'stand', title: 'Stand', purpose: 'report' as const, project: 'A', changedMs: 0 }
  expect(await aboutAfter('claude', [{}], [page])).toMatchObject({ pages: [page] })
  expect(await aboutAfter('claude', [{}])).not.toHaveProperty('pages')
  expect(await aboutAfter('claude', [{}], [page], false)).not.toHaveProperty('pages')
})

it('zählt die laufende Summe von Claude nicht mehrfach, auch in schon gespeicherten Chats; Token je Lauf schon', async () => {
  const usage = await usageAfter('claude', [{ costUSD: 0.17 }, { costUSD: 0.21 }, { costUSD: 0.9 }])
  expect(usage).toMatchObject({ runs: 3, inputTokens: 30, outputTokens: 15, costUSD: 0.9 })
})

describe('Token aus dem Zwischenspeicher (remote-control/257)', () => {
  const cached = (read: number, written: number) => ({ meter: { calls: [], models: [], cached: { read, written } } })
  it('zählt neue, geschriebene und gelesene zusammen und nennt die gelesenen für sich', async () => {
    const usage = await usageAfter('claude', [cached(79_557_465, 2_855_592), cached(1000, 0)])
    expect(usage).toMatchObject({ inputTokens: 20 + 79_557_465 + 2_855_592 + 1000, cachedTokens: 79_558_465 })
    expect(usage).not.toHaveProperty('partial')
  })
  it('nennt die Summe unvollständig, wenn ältere Aufträge von Claude nichts dazu enthalten, auch mit weiterem Konto', async () => {
    expect(await usageAfter('claude', [{}, cached(100, 20)])).toMatchObject({ inputTokens: 140, partial: true })
    const further = await usageAfter(FURTHER, [{}])
    expect(further).toMatchObject({ inputTokens: 10, partial: true })
    expect(further).not.toHaveProperty('cachedTokens')
  })
  it('sagt bei Codex und Ollama nichts dazu: Sie melden ihn nicht getrennt', async () => {
    for (const provider of ['codex', 'ollama']) {
      const usage = await usageAfter(provider, [{}])
      expect(usage).toMatchObject({ inputTokens: 10 })
      expect(Object.keys(usage!)).not.toEqual(expect.arrayContaining(['cachedTokens']))
      expect(usage).not.toHaveProperty('partial')
    }
  })
})

it('gibt weder Pfade noch Konten hinaus', async () => {
  const { chat, rows } = await computer({
    sources: { quota: accounts().ofChat, branchOf: async () => 'main' }
  })
  rows.push(inTerminal('weiteres', { account: FURTHER, cwd: '/home/kim/geheim', worktree: '/home/kim/geheim' }))
  for (const { id: session } of await chat.list()) {
    const about = await chat.abouts.read(session)
    const text = JSON.stringify(about)
    expect(text).not.toMatch(/\/root|\/other|\/home|kim|claude:|0b0c7c1e/)
    expect(Object.keys(v.parse(v.strictObject(remoteAbout.entries), about))).toContain('quota')
  }
  expect(await chat.abouts.read(crypto.randomUUID())).toBeUndefined()
})

it('unterscheidet gleich benannte Worktrees zweier Projekte über das Projekt, ohne ihren Pfad (remote-control/237)', async () => {
  const { chat, rows, sources } = await computer({
    sources: { quota: accounts().ofChat, branchOf: async () => 'export' }
  })
  const at = (tree: string) => inTerminal(tree, { cwd: tree, worktree: tree })
  rows.push(at('/other/.claude/worktrees/export'))
  sources.list.environmentList = async (path) => ({
    revision: 1,
    sessions: path === '/other' ? rows : [at('/root/.claude/worktrees/export')]
  })
  // Der nachgestellte Rechner nennt beide Projekte gleich.
  const pages = sources.registry.environmentPages
  sources.registry.environmentPages = () =>
    pages().map((open) =>
      open.environment.path === '/other' ? { ...open, environment: { ...open.environment, name: 'B' } } : open
    )
  const shown = (await chat.list()).filter(({ worktree }) => worktree)
  expect(shown.map(({ worktree }) => worktree)).toEqual(['export', 'export'])
  expect(shown.map(({ project }) => project).toSorted()).toEqual(['A', 'B'])
  const abouts = await Promise.all(shown.map(({ id: session }) => chat.abouts.read(session)))
  expect(abouts.map((about) => about?.worktree)).toEqual(['export', 'export'])
  expect(abouts.map((about) => about?.project)).toEqual(shown.map(({ project }) => project))
})

it('liest über den Server jedes gekoppelte Gerät; dauert das Kontingent, fragt es noch einmal', async () => {
  const about = { quota: [], project: 'A' }
  let ready = () => {}
  const slow = new Promise<void>((resolve) => (ready = resolve))
  const { call } = await pairedDevice(
    fakeRemoteChat({
      abouts: { ...noAbouts, readAtOnce: async () => about, read: () => slow.then(() => about) }
    }),
    cleanups
  )
  const one = crypto.randomUUID()
  expect(await call('/about-at-once/' + one)).toMatchObject({ status: 200, data: JSON.stringify(about) })
  const first = call('/about/' + one)
  ready()
  expect((await first).status).toBe(200)
})

describe('die Verknüpfungen (remote-control/238)', () => {
  const ticket = { kind: 'ticket' as const, id: 'chat/01' }
  async function linked() {
    const links = memoryLinks([
      { ...ticket, title: 'Eins', sessions: [] },
      { kind: 'ticket', id: 'chat/02', title: 'Zwei', sessions: [] }
    ])
    const { chat, sessions, windows } = await computer({ sources: { links } })
    const path = absolutePath('/root')
    const { id: session } = sessions.overview.list(path).sessions[0]!
    await links.places.link(path, [{ ...ticket, working: true }], {
      sessionId: session,
      providerId: 'fake',
      accountId: 'a'
    })
    return { chat, links, windows, row: (await chat.list())[0]! }
  }

  it('nennt sie im Blatt und liest nur, womit dieser Chat verknüpft ist', async () => {
    const { chat, row } = await linked()
    expect((await chat.abouts.readAtOnce(row.id))?.links).toEqual([
      { ...ticket, title: 'Eins', working: true, by: 'human' }
    ])
    expect(await chat.abouts.linked(row.id, ticket)).toEqual({
      ...{ title: 'chat/01', text: 'Text' },
      sessions: [row.id]
    })
    expect(await chat.abouts.linked(row.id, { ...ticket, id: 'chat/02' })).toBeUndefined()
    expect(await chat.abouts.linked(crypto.randomUUID(), ticket)).toBeUndefined()
  })

  it('sagt dazu, wenn das Projekt zu ist, statt nur ohne Verknüpfungen zu antworten', async () => {
    const { chat, windows, row } = await linked()
    expect(await chat.abouts.readAtOnce(row.id)).not.toHaveProperty('closed')
    windows.splice(0)
    await chat.list()
    const about = await chat.abouts.readAtOnce(row.id)
    expect(about).toMatchObject({ closed: true })
    expect(about).not.toHaveProperty('links')
  })

  it('löst eine, auch während der Stand am Handy ein anderer ist, und sagt, wenn es scheiterte', async () => {
    const { chat, links, row } = await linked()
    const unlink = () => chat.act({ id: row.id, sequence: 0, decision: 'unlink', link: ticket }, () => true)
    links.state.saves = false
    expect(await unlink()).toEqual({ reason: 'failed' })
    links.state.saves = true
    expect(await unlink()).toEqual({ value: true })
    expect((await chat.abouts.readAtOnce(row.id))?.links).toEqual([])
  })

  it('nimmt am Server nur richtig geschriebene Adressen an', async () => {
    const look = vi.fn(async () => ({ title: 'Eins', text: 'Text' }))
    const known = { ...noAbouts, linked: look }
    const { call } = await pairedDevice(fakeRemoteChat({ abouts: known }), cleanups)
    const session = crypto.randomUUID()
    expect((await call(linkedPath(session, ticket))).status).toBe(200)
    expect(look).toHaveBeenCalledExactlyOnceWith(session, ticket)
    for (const rest of ['ticket', 'repository/x', 'ticket/a/b', 'ticket/%E0%A4%A', 'ticket/%20'])
      expect((await call(`/linked/${session}/${rest}`)).status).toBe(400)
    expect(look).toHaveBeenCalledOnce()
  })
})
