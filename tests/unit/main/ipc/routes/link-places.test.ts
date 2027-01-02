/** Die Ablagen der Verknüpfungen (remote-control/238, 265): was ein Agent verknüpft, ändert keine Datei des Projekts. */
import { describe, expect, it, vi } from 'vitest'
import { linkPlaces, type PlaceParts } from '@src/main/ipc/routes/link-places'
import { jsonBoardSessions } from '@src/main/adapters/app-data/board-sessions'
import { jsonChatLinks } from '@src/main/adapters/app-data/chat-links'
import { APP_FILES } from '@src/main/ports/app-data'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { boardWriteOf, createSerially } from '@src/main/workflow'
import { createWorkContexts } from '@src/main/work-contexts'
import { linkedOnly } from '@src/main/workflow/linked-only'
import { createWorkflowReader } from '@src/main/workflow/read'
import { withBoardSessions } from '@src/main/workflow/board-sessions'
import { linkFeatureSession } from '@src/main/workflow/write-spec'
import { updateTicket } from '@src/main/workflow/write-ticket'
import { readBoard } from '@src/main/workflow/worktree-board'
import { absolutePath, entryPath, type AbsolutePath, type EntryPath } from '@src/shared/brands'
import type { LinkRef, LinkWish } from '@src/shared/sessions/chat-links'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { workflowStores } from '@tests/fakes/workflow-profile'

const root = absolutePath('/env')
const path = '.scratch/chat/issues/01-eins.md'
const spec = '.scratch/chat/spec.md'
const text = '---\nstage: ready\n---\n\n# 01: Eins\n\n**Status:** ready-for-agent\n\nText\n'
const session = sid('s1')
const chat = { sessionId: session, providerId: 'claude', accountId: 'a' }
const run = (stdout: string) => async () => ({ exitCode: 0, stdout, stderr: '' })
/** Ein Ordner mit Git für die Arbeitsstände, ohne Platte. */
const gitFolder = {
  kind: async (path: string) => (path.endsWith('.git') || path === '/env' ? ('directory' as const) : undefined),
  readText: async () => undefined,
  realPath: async (path: string) => path,
  directoryId: async (path: string) => `id:${path}`
} as unknown as Parameters<typeof createWorkContexts>[1]
const ticket: LinkRef = { kind: 'ticket', id: 'chat/01' }

/** Die Ablagen mit einem Ziel je Aufruf, wie die meisten Tests sie brauchen; `many` nimmt alle auf einmal. */
const single = (many: ReturnType<typeof linkPlaces>) => ({
  ...{ ...many, many },
  link: async (at: AbsolutePath, wish: LinkWish, by: typeof chat) => (await many.link(at, [wish], by))[0],
  unlink: async (at: AbsolutePath, target: LinkRef, sessions: (typeof session)[]) =>
    (await many.unlink(at, [target], sessions))[0],
  onlyInWorktree: async (at: AbsolutePath, target: LinkRef) => (await many.onlyInWorktree(at, [target]))[0]
})

function setup() {
  const { appData, files: data } = memoryAppData()
  const files = memoryFiles({ [path]: text, [spec]: '# Chat\n' })
  const readWorkflow = createWorkflowReader()
  const state = {
    readWorkflow,
    serially: createSerially(),
    linked: linkedOnly(),
    sessions: jsonBoardSessions(appData, 'posix')
  }
  const inFiles = (environment: AbsolutePath, folder: string, seen: EnvironmentFiles = files) =>
    readBoard(readWorkflow, seen, environment, folder, [], { error: vi.fn() })
  const board = {
    state,
    inFiles,
    read: async (environment: AbsolutePath, folder: string, seen?: EnvironmentFiles) =>
      withBoardSessions(await inFiles(environment, folder, seen), state.sessions.of(environment))
  }
  const store = memoryWorkContextStore()
  const workContexts = createWorkContexts(store, gitFolder)
  const gitCli = {
    listBranches: vi.fn(run('refs/heads/main\nrefs/heads/fertig\nrefs/heads/offen\n')),
    listWorktrees: vi.fn(
      run(
        'worktree /env\nHEAD a\nbranch refs/heads/main\n\n' +
          'worktree /env/.claude/worktrees/offen\nHEAD b\nbranch refs/heads/offen\n\n' +
          'worktree /daneben\nHEAD c\ndetached\n\n'
      )
    )
  }
  const pages: unknown[] = []
  const parts = {
    ...{ ...workflowStores(appData), files, board, workContexts, gitCli, pathPlatform: 'linux' },
    ...{
      git: { checkout: { idOfWorktree: async (_root: string, path: string) => ({ value: path.replace(/^.*\//, '') }) } }
    },
    ...{ worktrees: { viewsOf: () => [] }, registry: { environmentPages: () => pages } }
  } as unknown as PlaceParts
  const pulls = {
    known: vi.fn(async () => ({
      value: [
        {
          id: 'pr-a',
          number: 7,
          title: 'Sieben',
          state: 'merged' as const,
          branch: 'fertig',
          sessions: [session as string]
        },
        { id: 'pr-b', title: 'Entwurf', state: 'open' as const, sessions: [] }
      ]
    })),
    link: vi.fn(async () => ({ value: true as const })),
    unlink: vi.fn(async () => ({ value: true as const }))
  }
  const places = single(linkPlaces(parts, () => pulls))
  const read = (file: string) => new TextDecoder().decode(files.contents().get(file))
  const of = async ({ kind, id }: LinkRef) =>
    (await places.targets(root, chat, true)).targets.find((one) => one.kind === kind && one.id === id)
  /** Was der Mensch am Board verknüpft: Es steht in der Datei. */
  async function byHuman(kind: 'ticket' | 'feature') {
    const write = await boardWriteOf(parts, root)
    if (kind === 'feature') return linkFeatureSession(write, { feature: 'chat', sessionId: session })
    const { hash } = (await inFiles(root, '.scratch')).tickets[0]!
    return updateTicket(write, entryPath(path), hash, { kind: 'linkSession', sessionId: session })
  }
  return { places, parts, pulls, gitCli, workContexts, data, read, of, state, appData, board, byHuman }
}

describe('Ablagen der Verknüpfungen', () => {
  const feature: LinkRef = { kind: 'feature', id: 'chat' }

  it('nennt die Sessions eines Tickets, vom Agenten und vom Menschen verknüpft (274)', async () => {
    const { places, byHuman } = setup()
    expect(await places.ticketSessions(root, 'chat/01')).toEqual([])
    await places.link(root, ticket, { ...chat, sessionId: sid('s2') })
    await byHuman('ticket')
    expect([...(await places.ticketSessions(root, 'chat/01'))].sort()).toEqual(['s1', 's2'])
    expect(await places.ticketSessions(root, 'chat/09')).toEqual([])
  })

  it.each([ticket, feature])('merkt $kind $id nur auf dem Rechner, auch nach einem Neustart', async (target) => {
    const { places, read, of, board, appData } = setup()
    expect(await places.link(root, target, chat)).toBeUndefined()
    expect([read(path), read(spec)]).toEqual([text, '# Chat\n'])
    expect(await of(target)).toMatchObject({ sessions: ['s1'] })
    expect(await of(target)).not.toHaveProperty('written')
    const shown = await board.read(root, '.scratch')
    expect(target.kind === 'ticket' ? shown.tickets[0]?.sessions : shown.features[0]?.sessions).toEqual(['s1'])
    expect(jsonBoardSessions(appData, 'posix').of(root)).toMatchObject([{ ...target, session: 's1' }])
    expect(await places.unlink(root, target, [session, sid('frueher')])).toBeUndefined()
    expect((await of(target))?.sessions).toEqual([])
    expect([read(path), read(spec)]).toEqual([text, '# Chat\n'])
  })

  it.each([
    [ticket, path],
    [feature, spec]
  ] as const)('zeigt und löst, was für $0.kind schon in der Datei steht', async (target, file) => {
    const { places, read, of, byHuman } = setup()
    const before = read(file)
    await byHuman(target.kind as 'ticket' | 'feature')
    expect(read(file)).toContain('s1')
    expect(await of(target)).toMatchObject({ sessions: ['s1'], written: { file, sessions: ['s1'] } })
    expect(await places.unlink(root, target, [session])).toBeUndefined()
    expect(read(file)).not.toContain('s1')
    expect(before).not.toContain('s1')
  })

  it('ändert viele in einem Zug: das Board einmal gelesen und gespeichert, Fehlendes nennt es (536)', async () => {
    const { places, board, of, state, pulls } = setup()
    const [inFiles, saved] = [vi.spyOn(board, 'inFiles'), vi.fn()]
    state.sessions.onSaved(saved)
    const missing: LinkRef = { kind: 'ticket', id: 'chat/09' }
    const targets: LinkRef[] = [ticket, { kind: 'pull-request', id: 'pr-b' }, missing, feature]
    const outcomes = [undefined, undefined, 'unavailable', undefined]
    expect(await places.many.link(root, targets, chat)).toEqual(outcomes)
    expect([inFiles.mock.calls.length, saved.mock.calls.length, pulls.known.mock.calls.length]).toEqual([1, 1, 1])
    expect((await of(ticket))?.sessions).toEqual(['s1'])
    expect(await places.many.unlink(root, targets, [session])).toEqual(outcomes)
    expect(saved).toHaveBeenCalledTimes(2)
    expect(state.sessions.of(root)).toEqual([])
  })

  it('merkt sich, an welchem Ticket der Chat arbeitet; die Datei nennt nur solche', async () => {
    const { places, of, byHuman } = setup()
    await places.link(root, ticket, chat)
    expect(await of(ticket)).toMatchObject({ sessions: ['s1'], onlyLinked: ['s1'] })
    await places.link(root, { ...ticket, working: true }, chat)
    expect(await of(ticket)).not.toHaveProperty('onlyLinked')
    await places.unlink(root, ticket, [session])
    await places.link(root, ticket, chat)
    await byHuman('ticket')
    expect(await of(ticket)).not.toHaveProperty('onlyLinked')
  })

  it('merkt sich die Schreibung beim Lösen, damit sie kein Ereignis des Tickets wird', async () => {
    const { places, state, byHuman } = setup()
    await byHuman('ticket')
    const note = vi.spyOn(state.linked, 'note')
    await places.unlink(root, ticket, [session])
    expect(note).toHaveBeenCalledExactlyOnceWith(path, expect.any(String), expect.any(String))
  })

  it('löst am Board des Rechners auch, was der Agent verknüpfte', async () => {
    const { places, parts, board, read } = setup()
    await places.link(root, ticket, chat)
    const write = await boardWriteOf(parts, root)
    const { hash } = (await board.read(root, '.scratch')).tickets[0]!
    const change = { kind: 'unlinkSession' as const, sessionIds: [session] }
    expect(await updateTicket(write, entryPath(path), hash, change)).toMatchObject({ ticket: { sessions: [] } })
    expect((await board.read(root, '.scratch')).tickets[0]?.sessions).toEqual([])
    expect(read(path)).toBe(text)
  })

  it('verliert keine von mehreren Verknüpfungen und trennt die Projekte', async () => {
    const { places, of, state } = setup()
    await Promise.all(['s1', 's2', 's3'].map((id) => places.link(root, ticket, { ...chat, sessionId: sid(id) })))
    expect((await of(ticket))?.sessions).toEqual(['s1', 's2', 's3'])
    expect(state.sessions.of(absolutePath('/andere'))).toEqual([])
  })

  it('merkt Epics nur auf dem Rechner und fasst das Projekt dafür nicht an', async () => {
    const { places, data, read } = setup()
    const epic: LinkRef = { kind: 'epic', id: 'handy' }
    expect(await places.link(root, epic, chat)).toBeUndefined()
    expect(data.get(APP_FILES.epicSessions)).toEqual({ '/env': { handy: ['s1'] } })
    expect(await places.unlink(root, epic, [session])).toBeUndefined()
    expect(data.get(APP_FILES.epicSessions)).toEqual({ '/env': {} })
    expect([read(path), read(spec)]).toEqual([text, '# Chat\n'])
  })

  it('findet Pull Requests unter ihrer Nummer, ohne eine unter ihrer Kennung', async () => {
    const { places, pulls, of } = setup()
    expect(await of({ kind: 'pull-request', id: '7' })).toMatchObject({ state: 'merged', sessions: ['s1'] })
    await places.link(root, { kind: 'pull-request', id: 'pr-b' }, chat)
    await places.unlink(root, { kind: 'pull-request', id: '7' }, [session])
    expect(pulls.link).toHaveBeenCalledWith({ root, id: 'pr-b', session })
    expect(pulls.unlink).toHaveBeenCalledWith({ root, id: 'pr-a', sessions: [session] })
    expect(await places.link(root, { kind: 'pull-request', id: '99' }, chat)).toBe('unavailable')
  })

  it.each(['busy', 'conflict', 'unavailable', 'uncertain'] as const)(
    'nennt den Grund eines Pull Requests: %s',
    async (reason) => {
      const { places, pulls } = setup()
      const refuse = async () => ({ reason }) as never
      pulls.link.mockImplementation(refuse)
      pulls.unlink.mockImplementation(refuse)
      const told = reason === 'uncertain' ? 'unavailable' : reason
      expect(await places.link(root, { kind: 'pull-request', id: '7' }, chat)).toBe(told)
      expect(await places.unlink(root, { kind: 'pull-request', id: '7' }, [session])).toBe(told)
    }
  )

  it.each([
    ['ticket', 'neu/03', true],
    ['feature', 'neu', true],
    ['epic', 'umbau', true],
    ['ticket', 'neu/04', false],
    ['ticket', 'neu/3', false],
    ['ticket', 'neu', false],
    ['ticket', '../neu/03', false],
    ['feature', '..', false],
    ['epic', 'fremd', false],
    ['branch', 'offen', false]
  ] as const)('kennt, was erst in einem Worktree steht: %s %s', async (kind, id, there) => {
    const { parts } = setup()
    const worktree = absolutePath('/env/.claude/worktrees/offen')
    const inWorktree = memoryFiles({
      '.scratch/neu/issues/03-drei.md': text,
      '.minimap/workflow.json': JSON.stringify({
        epics: [{ id: 'umbau', title: 'Umbau', description: '', features: [] }]
      })
    })
    const on = (environment: AbsolutePath) => (environment === worktree ? inWorktree : parts.files)
    const files = {
      ...parts.files,
      list: (environment: AbsolutePath, folder: EntryPath) => on(environment).list(environment, folder),
      readText: (environment: AbsolutePath, entry: EntryPath) => on(environment).readText(environment, entry)
    }
    const places = single(linkPlaces({ ...parts, files }, () => undefined))
    expect(await places.onlyInWorktree(root, { kind, id })).toBe(there)
  })

  it('kennt kein Ziel, das im Datenordner der App liegt, und schreibt dort nicht', async () => {
    const { parts } = setup()
    const open = memoryFiles({ [path]: text, [spec]: '# Chat\n' })
    const files = { ...open, dataFolder: { view: () => memoryFiles({}) } } as never
    const places = single(linkPlaces({ ...parts, files }, () => undefined))
    const { targets } = await places.targets(root, chat, true)
    expect(targets.filter(({ kind }) => kind === 'ticket' || kind === 'feature')).toEqual([])
    expect(await places.link(root, ticket, chat)).toBe('unavailable')
    expect(parts.board.state.sessions?.of(root)).toEqual([])
    expect(await places.sourceOf(root, ticket)).toBeUndefined()
    expect(new TextDecoder().decode(open.contents().get(path))).toBe(text)
  })

  it('nimmt den Stand von vorhin nur für jemanden, der regelmäßig nachsieht (313)', async () => {
    const { places, board } = setup()
    const inFiles = vi.spyOn(board, 'inFiles')
    await places.targets(root, chat, false, { follows: true })
    await places.targets(root, chat, true)
    expect(inFiles.mock.calls.map((call) => (call as unknown[])[3])).toEqual([{ follows: true }, undefined])
  })

  it('sagt, was es nicht lesen konnte', async () => {
    const { parts } = setup()
    expect((await linkPlaces(parts, () => undefined).targets(root, chat, true)).unread).toEqual(['pull-request'])
  })
})

describe('Branches und Worktrees', () => {
  it('nennt sie mit ihrem Stand und fasst nichts an', async () => {
    const { of, places, data, read } = setup()
    expect(await of({ kind: 'branch', id: 'fertig' })).toMatchObject({ state: 'merged' })
    expect(await of({ kind: 'branch', id: 'offen' })).not.toHaveProperty('state')
    expect(await of({ kind: 'worktree', id: '.claude/worktrees/offen' })).toBeDefined()
    expect(await of({ kind: 'worktree', id: '/daneben' })).toBeDefined()
    expect(await of({ kind: 'worktree', id: '' })).toBeUndefined()
    expect(await places.link(root, { kind: 'branch', id: 'offen' }, chat)).toBeUndefined()
    expect([data.size, read(path), read(spec)]).toEqual([0, text, '# Chat\n'])
  })

  it('nennt, wie Ereignisse ein Ticket und einen Worktree nennen (239)', async () => {
    const { places } = setup()
    const { targets } = await places.targets(root, chat, true)
    const at = (kind: string) => targets.filter((one) => one.kind === kind).map((one) => one.at)
    expect(at('ticket')).toEqual([path])
    expect(at('worktree')).toEqual(['offen', 'daneben'])
  })

  it('zeigt, was zu einem Branch gehört', async () => {
    const { places } = setup()
    expect(await places.sourceOf(root, { kind: 'branch', id: 'offen' })).toEqual({
      title: 'offen',
      text: '- Branch: offen\n- Worktree: .claude/worktrees/offen'
    })
    expect(await places.sourceOf(root, { kind: 'branch', id: 'fertig' })).toMatchObject({
      text: '- Branch: fertig\n- Pull Request: #7 Sieben'
    })
  })

  it('hält eine Antwort, die Git schuldig blieb, nicht für „gibt es nicht“', async () => {
    const { places, gitCli } = setup()
    gitCli.listBranches.mockResolvedValue({ exitCode: 128, stdout: '', stderr: '' })
    gitCli.listWorktrees.mockResolvedValue({ exitCode: 128, stdout: '', stderr: '' })
    expect((await places.targets(root, chat, true)).unread).toEqual(['branch', 'worktree'])
  })
})

describe('Arbeitsstände', () => {
  async function seeded() {
    const all = setup()
    const made = await all.workContexts.as({ kind: 'user' }).create(root, {
      operationId: crypto.randomUUID(),
      title: 'Verknüpfen',
      entries: [{ id: crypto.randomUUID(), section: 'goal', text: 'Ziel' }],
      provenance: { origin: 'user' },
      template: 'feature'
    })
    if (!('value' in made)) throw Error(made.reason)
    const target: LinkRef = { kind: 'work-context', id: made.value.id }
    const seen = async (human: boolean) =>
      (await all.places.targets(root, chat, human)).targets.find(({ id }) => id === target.id)
    return { ...all, target, seen }
  }

  it('sieht der Agent erst, wenn er sie lesen darf; Verknüpfen gibt ihm dieses Recht nicht', async () => {
    const { places, target, seen } = await seeded()
    expect(await seen(true)).toMatchObject({ title: 'Verknüpfen', sessions: [] })
    expect(await seen(false)).toBeUndefined()
    expect(await places.link(root, target, chat)).toBeUndefined()
    // Verknüpft nennt Minimap die Kennung, den Titel aber nur dem Menschen.
    expect(await seen(false)).toEqual({ ...target, sessions: [session] })
    expect(await seen(true)).toMatchObject({ title: 'Verknüpfen', sessions: [session] })
  })

  it('löst nur die eigene Session', async () => {
    const { places, target, seen } = await seeded()
    await places.link(root, target, chat)
    await places.link(root, target, { ...chat, sessionId: sid('s2') })
    expect(await places.unlink(root, target, [session, sid('frueher')])).toBeUndefined()
    expect((await seen(true))?.sessions).toEqual(['s2'])
  })

  it('zeigt am Handy nur freigegebene Abschnitte', async () => {
    const { places, target, workContexts } = await seeded()
    expect(await places.sourceOf(root, target)).toMatchObject({ text: expect.stringContaining('Ziel') })
    const hidden = { section: 'goal', role: 'private', confirm: false, export: false } as const
    await workContexts.setSectionRight(root, target.id, hidden)
    expect(await places.sourceOf(root, target)).toMatchObject({ text: expect.not.stringContaining('Ziel') })
  })
})

it('behält über einen Neustart, was der Agent setzte, und verwirft Unlesbares', () => {
  const { appData, data } = setup()
  const mark = { ...ticket, title: 'Eins' }
  expect(jsonChatLinks(appData).save('a', [mark])).toBe(true)
  expect(jsonChatLinks(appData).of('a')).toEqual([mark])
  data.set(APP_FILES.chatLinks, { a: [mark, { kind: 'fremd', id: 'x' }, 7], b: 'kaputt' })
  expect([jsonChatLinks(appData).of('a'), jsonChatLinks(appData).of('b')]).toEqual([[mark], []])
})
