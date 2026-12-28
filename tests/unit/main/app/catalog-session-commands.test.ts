import { createAgentApiGate } from '@src/main/agent-api'
import { sessionCommands } from '@src/main/agent-api/sessions/commands'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createTerminals } from '@src/main/terminal'
import type { PtyHandle } from '@src/main/ports/pty'
import { fakePtyPort } from '@tests/fakes/pty'
import { wid } from '@tests/fakes/connection'
import { codex, ownAgent } from '../agent-api/access-register.testutil'
import { expect, it, vi, onTestFinished } from 'vitest'
import { parse } from 'valibot'
import { directAliases } from '@src/main/app/direct-aliases'
import { catalogSessionCommands } from '@src/main/app/catalog-session-commands'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { createNativeFolders } from '@src/main/git'
import { dependencies, noWorktrees } from '../sessions/new-session-fakes'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/repo')
function setup(mode: 'complete' | 'wait' = 'complete', blocked = false) {
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const provider = fakeNativeProvider(mode)
  const folders = createNativeFolders({
    platform: 'posix',
    linked: async () => ['/tree'],
    realPath: async (path) => path,
    directoryId: async (path) => path,
    occupied: async () => () => false,
    reserve: () => ({ dispose: vi.fn() })
  })
  const ownership = createSessionOwnership(book)
  const ptys = fakePtyPort({ startedAtOnce: !blocked, onKill: (pty) => pty.exit({ killed: true }) })
  const scopes = createConnectionScopes(vi.fn())
  const terminals = createTerminals({
    ownership,
    pty: ptys.port,
    scopeOf: scopes.scopeOf,
    trackSession: book.terminal,
    log: { info: vi.fn() },
    attachSession: vi.fn()
  })
  onTestFinished(() => {
    scopes.dispose()
    ptys.port.shutdown()
  })
  const terminal = {
    strategy: 'direct' as const,
    availability: async () => ({ value: { models: [] } }),
    launch: async (_path: string, _options: unknown, prompt?: string, env?: Readonly<Record<string, string>>) => ({
      value: { file: 'demo', args: ['--', prompt ?? ''], env: { A: 'B', ...env }, startMarker: null }
    })
  }
  const insert = vi.fn(() => true as const)
  const aliases = directAliases({ load: () => ({ value: [] }), insert }, ownership)
  const sessions = {
    snapshotKnownIds: async () => new Set([sid('alt')]),
    discoverStartedSession: async () => sid('gespraech'),
    resumeCommand: vi.fn()
  }
  const gemini = { ...terminal, sessions }
  const accountStop = vi.fn<() => 'account-off' | undefined>()
  const native = testSessions(nativeAppData(), provider, folders, undefined, undefined, ownership, [], {
    sessionRegister: book,
    accountStop
  })
  onTestFinished(() => native.dispose())
  const start = vi.spyOn(provider, 'start')
  const sessionHistory = vi.fn().mockResolvedValue({ value: [] })
  const link = vi.fn().mockResolvedValue({ value: true })
  const place = vi.fn().mockResolvedValue({ value: { worktree: '/tree' } })
  const prepare = vi.fn().mockResolvedValue({ ok: true })
  const run = vi.fn(async () => ({ stdout: 'backgrounded · e122b841', stderr: '', exitCode: 0 }))
  const base = dependencies(run, async () => sid('background'))
  const needsApproval = vi.fn(async () => false)
  const stop = vi.fn(async () => ({ ok: true }))
  const create = vi.fn().mockResolvedValue({ path: '/tree' })
  const terminalAllowed = vi.fn(() => true)
  const commands = catalogSessionCommands({
    terminalAllowed,
    needsApproval,
    stop,
    dependencies: {
      ...base,
      directTerminalFor: (id) =>
        id === 'gemini' ? { ...sessions, startCommand: vi.fn(), bind: aliases.forInstance(id).bind } : undefined,
      platform: { id: 'linux' },
      terminals,
      files: memoryFiles({ README: 'hi' }),
      worktrees: {
        ...noWorktrees(),
        rootsOf: () => ['/tree'],
        create,
        prepare
      }
    },
    native,
    ownership,
    book,
    folders,
    terminals,
    providers: {
      resolve: (instanceId) => ({
        instanceId,
        native: provider,
        terminal:
          instanceId === 'claude'
            ? { strategy: 'background', jobs: vi.fn() as never, availability: vi.fn() }
            : instanceId === 'gemini'
              ? gemini
              : terminal
      })
    },
    rename: {} as Parameters<typeof catalogSessionCommands>[0]['rename'],
    sessions: { sessionHistory, cwdInEnvironment: async () => root },
    pulls: () => ({ place, link }),
    promptText: catalogueTexts('de')
  })
  const launch = (source?: string, extra: object = {}) =>
    commands.start(
      root,
      parse(sessionsStart.input, { kind: 'native', provider: 'fake', prompt: 'Hallo', source, ...extra }),
      new AbortController().signal
    )
  const direct = (extra: object = {}) =>
    commands.start(
      root,
      parse(sessionsStart.input, { kind: 'terminal', provider: 'fake', prompt: '--erster Auftrag', ...extra }),
      new AbortController().signal
    )
  return {
    folders,
    ownership,
    insert,
    direct,
    terminalAllowed,
    ptys,
    terminals,
    provider,
    needsApproval,
    stop,
    create,
    commands,
    book,
    launch,
    start,
    accountStop,
    sessionHistory,
    prepare,
    link,
    run
  }
}

it('startet ohne Fenster, führt das Gespräch im Register, benennt es um und beendet es', async () => {
  const { commands, book, launch, start } = setup()
  const reply = await launch()
  if ('reason' in reply) throw Error(reply.reason)
  const { session } = parse(sessionsStart.output, reply.value)
  expect(start).toHaveBeenCalledOnce()
  expect(book.get(session)).toMatchObject({ kind: 'native', holder: 'core' })
  expect(await commands.edit(root, book.get(session)!, 'Plan')).toMatchObject({ value: { session } })
  expect(book.get(session)?.title).toBe('Plan')
  expect(await commands.edit(root, book.get(session)!)).toMatchObject({ value: { session } })
  expect(book.get(session)?.lifecycle).toBe('ended')
})
it('prüft Konto und Verlauf vor dem Start und übergibt den Auftrag genau einmal', async () => {
  const { book, launch, start, accountStop, sessionHistory } = setup()
  accountStop.mockReturnValueOnce('account-off')
  expect(await launch()).toEqual({ reason: 'account-off' })
  book.background(sid('old'), root, root)
  expect(await launch('old')).toEqual({ reason: 'no-history' })
  expect(start).not.toHaveBeenCalled()
  sessionHistory.mockResolvedValue({ value: [{ kind: 'message', role: 'user', text: 'Vorgeschichte' }] })
  expect(await launch('old')).toMatchObject({ ok: true })
  expect(start).toHaveBeenCalledOnce()
  expect(start.mock.calls[0]?.[0].prompt).toContain('Vorgeschichte')
})

it('bereitet den neuen Worktree vor und verknüpft die Session im bestehenden PR-Worktree', async () => {
  const { direct, ptys, prepare, link } = setup()
  expect(await direct({ worktree: { base: 'main', short: 'demo' } })).toMatchObject({ ok: true })
  expect(prepare).toHaveBeenCalledOnce()
  expect(ptys.last().request.cwd).toBe('/tree')
  ptys.last().exit()
  const reply = await direct({ pullRequest: 'pr1' })
  if ('reason' in reply) throw Error(reply.reason)
  expect(link).toHaveBeenCalledWith({ root, id: 'pr1', session: reply.value.session })
  expect(ptys.last().request.cwd).toBe('/tree')
  expect(prepare).toHaveBeenCalledOnce()
})

it('bereitet den neuen Worktree vor und verknüpft den Chat im bestehenden PR-Worktree', async () => {
  const { launch, prepare, link, book } = setup()
  const first = await launch(undefined, { worktree: { base: 'main', short: 'demo' } })
  if ('reason' in first) throw Error(first.reason)
  expect(book.get(parse(sessionsStart.output, first.value).session)?.place.cwd).toBe('/tree')
  expect(prepare).toHaveBeenCalledOnce()
  const reply = await launch(undefined, { pullRequest: 'pr1' })
  if ('reason' in reply) throw Error(reply.reason)
  expect(link).toHaveBeenCalledWith({ root, id: 'pr1', session: reply.value.session })
  expect(book.get(parse(sessionsStart.output, reply.value).session)?.place.cwd).toBe('/tree')
  expect(prepare).toHaveBeenCalledOnce()
})
it('startet ohne Fenster eine direkte PTY, sperrt den Ordner bis zum Prozessende und tippt nichts', async () => {
  const { commands, book, direct, ptys, terminals } = setup()
  const reply = await direct()
  if ('reason' in reply) throw Error(reply.reason)
  const id = parse(sessionsStart.output, reply.value).session
  const row = book.get(id)!
  expect(row).toMatchObject({ lifecycle: 'detached', holder: 'core', observers: [] })
  expect(terminals.terminalOwner(id)).toBeUndefined()
  expect(await direct()).toEqual({ reason: 'session-busy' })
  expect(ptys.spawned).toHaveLength(1)
  const pty = ptys.last()
  expect(pty.request).toMatchObject({
    file: 'demo',
    agentSession: id,
    cwd: root,
    args: ['--', '--erster Auftrag'],
    tree: 'session',
    cols: 100,
    rows: 30,
    env: { A: 'B' }
  })
  expect(pty.written).toEqual([])
  expect(pty.resized).toEqual([])
  expect(await commands.edit(root, row)).toEqual({ ok: true, value: { session: id } })
  expect(pty.exited).toBe(true)
  expect(book.get(id)?.lifecycle).toBe('ended')
  expect(await direct()).toMatchObject({ ok: true })
})

it('bindet das erste Gemini-Gespräch an die lokale Kennung und sperrt beide für weitere Schreiber', async () => {
  const { direct, ptys, insert, ownership } = setup()
  const reply = await direct({ provider: 'gemini' })
  if ('reason' in reply) throw Error(reply.reason)
  const { session } = parse(sessionsStart.output, reply.value)
  ptys.last().output('Bereit')
  const conversation = sid('gespraech')
  await vi.waitFor(() => expect(insert).toHaveBeenCalledWith(session, { instanceId: 'gemini', conversation }))
  expect(ownership.sameSession(session, conversation)).toBe(true)
  expect(ownership.reserve(conversation, 'direct')).toBeUndefined()
})

it('übergibt Gemini den Worktree wie beim Start aus dem Dialog', async () => {
  const { direct, ptys } = setup()
  for (const place of [{ worktree: { base: 'main', short: 'demo' } }, { pullRequest: 'pr1' }]) {
    expect(await direct({ provider: 'gemini', ...place })).toMatchObject({ ok: true })
    expect(ptys.last().request.env).toMatchObject({
      A: 'B',
      MINIMAP_WORKTREE: 'tree',
      MINIMAP_WORKTREE_BRANCH: '',
      MINIMAP_WORKTREE_BASE: ''
    })
    ptys.last().exit()
  }
})

function directGate({ book, commands }: ReturnType<typeof setup>) {
  return createAgentApiGate({
    operations: [sessionsStart] as const,
    handlers: sessionCommands({ register: book, commands, history: async () => [], refresh: async () => {} }),
    isOpen: () => true,
    access: { check: () => ({ ok: true, level: 'control' }) }
  })
}

const call = { operation: 'sessions.start', input: { kind: 'terminal', provider: 'fake', prompt: 'Auftrag' } }
it.each([codex(root), ownAgent(root)])('startet für $kind ohne die Funktion eines offenen Fensters', async (caller) => {
  const app = setup()
  const gate = directGate(app)
  const windowStart = vi.fn(async () => ({ ok: true as const, value: { session: sid('window') } }))
  const start = () => gate.answer({ ...call, caller, folder: root, windowStart })
  expect(await start()).toHaveProperty('value.session')
  expect(windowStart).not.toHaveBeenCalled()
  expect(app.create).not.toHaveBeenCalled()
  expect(app.run).not.toHaveBeenCalled()
  expect(app.book.snapshot().records).toHaveLength(1)
  expect(await start()).toMatchObject({ reason: 'session-busy' })
  expect(app.ptys.spawned).toHaveLength(1)
  expect(app.ptys.last().written).toEqual([])
})

it('startet mit und ohne Fenster dieselbe Befehlszeile, Umgebung und Prozessart', async () => {
  const app = setup()
  const gate = directGate(app)
  const spawn = vi.spyOn(app.ptys.port, 'spawn')
  const caller = { kind: 'owner', environment: root } as const
  const start = (window?: ReturnType<typeof wid>) => gate.forWindow.answer({ ...call, caller: { ...caller, window } })
  expect(await start()).toHaveProperty('value.session')
  const first = app.ptys.last()
  first.exit()
  expect(await start(wid(3))).toHaveProperty('value.session')
  const next = app.ptys.last()
  expect(spawn.mock.calls.map(([, origin]) => origin)).toEqual(['windowless-session-start', undefined])
  expect(next).not.toBe(first)
  expect(next.request.agentSession).not.toBe(first.request.agentSession)
  expect(next.request).toEqual({ ...first.request, agentSession: next.request.agentSession })
})

it('teilt einen beaufsichtigten Ordner nur mit einem echten Fenster, auch bei einer Anfragekennung', async () => {
  const app = setup()
  const gate = directGate(app)
  const probe = vi.spyOn(app.folders, 'claimWriter')
  const existing = await app.folders.claimWriter(root, root, { kind: 'terminal', attended: true, canShare: () => true })
  if ('reason' in existing) throw Error(existing.reason)
  probe.mockClear()
  const caller = { kind: 'owner', environment: root } as const
  const input = { ...call.input, request: 'fenster' }
  expect(await gate.forWindow.answer({ ...call, caller })).toMatchObject({ reason: 'session-busy' })
  expect(await gate.answer({ ...call, caller: codex(root), folder: root })).toMatchObject({ reason: 'session-busy' })
  expect(await gate.forWindow.answer({ ...call, input, caller: { ...caller, window: wid(8) } })).toHaveProperty(
    'value.session'
  )
  expect(probe.mock.calls.map(([, , writer]) => !!writer.attended)).toEqual([false, false, true])
  expect(app.ptys.spawned).toHaveLength(1)
  existing.value.dispose()
})

it('reserviert vor der ersten Wartezeit und vergibt bei gleichzeitigem Start genau eine PTY', async () => {
  const { direct, ptys, ownership } = setup()
  const reserve = vi.spyOn(ownership, 'reserve')
  const first = direct()
  expect(reserve).toHaveBeenCalledOnce()
  const results = await Promise.all([first, direct()])
  expect(results.filter((result) => 'value' in result)).toHaveLength(1)
  expect(results).toContainEqual({ reason: 'session-busy' })
  expect(ptys.spawned).toHaveLength(1)
})

it.each([{ kind: 'host-lost', restartBlocked: true }, { kind: 'start-timeout' }] as const)(
  'hält den Schreiber nach $kind ohne Prozessnachweis trotz abgelehntem Start',
  async (exit) => {
    const { direct, ptys, terminals } = setup('complete', true)
    const core = vi.spyOn(terminals, 'startCoreDirect')
    const result = direct()
    await vi.waitFor(() => expect(ptys.spawned).toHaveLength(1))
    ptys.last().exit(exit)
    expect(await result).toEqual({ reason: 'unavailable' })
    expect(core.mock.calls[0]![1]?.current()).toBe(true)
    expect(await direct()).toEqual({ reason: 'session-busy' })
    expect(ptys.spawned).toHaveLength(1)
  }
)

it('gibt nur bei nachweislichem Fehlstart frei und ignoriert den alten Nachweis nach dem nächsten Spawn', async () => {
  const { direct, ptys, terminals } = setup('complete', true)
  const core = vi.spyOn(terminals, 'startCoreDirect')
  const spawn = ptys.port.spawn
  const old: Parameters<PtyHandle['onExit']>[0][] = []
  vi.spyOn(ptys.port, 'spawn').mockImplementationOnce((request) => {
    const pty = spawn(request)
    const subscribe = pty.onExit
    vi.spyOn(pty, 'onExit').mockImplementation((listener) => {
      old.push(listener)
      return subscribe(listener)
    })
    return pty
  })
  const failed = direct()
  await vi.waitFor(() => expect(ptys.spawned).toHaveLength(1))
  const exit = { kind: 'open-failed', error: 'ENOENT' } as const
  ptys.last().exit(exit)
  expect(await failed).toEqual({ reason: 'unavailable' })
  expect(core.mock.calls[0]![1]?.current()).toBe(false)
  const next = direct()
  await vi.waitFor(() => expect(ptys.spawned).toHaveLength(2))
  ptys.last().start()
  expect(await next).toHaveProperty('value.session')
  expect(old.length).toBeGreaterThan(0)
  for (const notify of old) notify(exit, 'never-started')
  expect(core.mock.calls[1]![1]?.current()).toBe(true)
  expect(await direct()).toEqual({ reason: 'session-busy' })
  expect(ptys.spawned).toHaveLength(2)
})

it('übergibt den Prompt beim Hintergrundstart als Argument', async () => {
  const { launch, run } = setup()
  expect(run).not.toHaveBeenCalled()
  expect(await launch(undefined, { kind: 'terminal', provider: 'claude' })).toMatchObject({
    value: { session: 'background' }
  })
  expect(run.mock.calls.flat()).toContainEqual(['--bg', '--', 'Hallo '])
})

it('prüft Modell und Zustimmung vor dem Anlegen und nennt einen nachträglich gesperrten Worktree', async () => {
  const { launch, create, needsApproval, prepare } = setup()
  const worktree = { base: 'main', short: 'demo' }
  expect(await launch(undefined, { worktree, model: 'unbekannt' })).toEqual({ reason: 'permission-required' })
  needsApproval.mockResolvedValueOnce(true)
  expect(await launch(undefined, { worktree })).toEqual({ reason: 'setup-approval' })
  expect(create).not.toHaveBeenCalled()
  prepare.mockResolvedValueOnce({ ok: false, approval: ['install'], origins: [] })
  expect(await launch(undefined, { worktree })).toMatchObject({
    reason: 'setup-approval',
    detail: { worktree: '/tree' }
  })
})

it('erkennt gleichzeitige und spätere Wiederholungen und öffnet einen leeren Chat ohne Auftrag', async () => {
  const { launch, start } = setup()
  const begin = () => launch(undefined, { request: 'eins' })
  const [first, second] = await Promise.all([begin(), begin()])
  expect(first).toHaveProperty('value.session')
  expect(second).toEqual(first)
  expect(await begin()).toEqual(first)
  expect(await launch(undefined, { prompt: '' })).toHaveProperty('value.session')
  expect(start).toHaveBeenCalledOnce()
})

it('beendet ein über den Katalog gestartetes Hintergrundterminal über den Stoppdienst', async () => {
  const { launch, stop, commands, book, run } = setup()
  const input = { kind: 'terminal', provider: 'claude', request: 'retry' }
  expect(await launch(undefined, { ...input, model: 'm' })).toHaveProperty('reason')
  expect(run).not.toHaveBeenCalled()
  const first = await launch(undefined, input)
  expect(await launch(undefined, input)).toEqual(first)
  expect(run).toHaveBeenCalledOnce()
  const row = book.get(sid('background'))!
  expect(row.origin.catalogStart).toBe(true)
  expect(await commands.edit(root, row)).toHaveProperty('value')
  expect(stop).toHaveBeenCalledWith(row.id)
  book.background(row.id, root, root)
  expect(book.get(row.id)?.origin.catalogStart).toBeUndefined()
  expect(await commands.edit(root, row)).toHaveProperty('reason')
  expect(stop).toHaveBeenCalledOnce()
})

it('wartet auf die spätere Bestätigung des Abbruchs und erlaubt erneutes Beenden', async () => {
  const { provider, launch, commands, book } = setup('wait')
  const interrupt = provider.interrupt.bind(provider)
  vi.spyOn(provider, 'interrupt').mockImplementation(async (input) => {
    setTimeout(() => void interrupt(input), 10)
    return { value: true }
  })
  const reply = await launch()
  if ('reason' in reply) throw Error(reply.reason)
  const { session } = parse(sessionsStart.output, reply.value)
  const end = () => commands.edit(root, book.get(session)!)
  expect(await end()).toMatchObject({ value: { session } })
  expect(await end()).toMatchObject({ value: { session } })
  expect(provider.interrupt).toHaveBeenCalledOnce()
})

it('weist einen anderen Auftrag unter derselben Kennung während und nach dem Start ab', async () => {
  const { launch, start } = setup()
  const first = launch(undefined, { request: 'gleich' })
  const changed = () => launch(undefined, { request: 'gleich', prompt: 'Anderer Auftrag' })
  expect(await changed()).toEqual({ reason: 'conflict' })
  expect(await first).toHaveProperty('value.session')
  expect(await changed()).toEqual({ reason: 'conflict' })
  expect(start).toHaveBeenCalledOnce()
})

it('lässt die Wiederholung weiterlaufen, wenn der erste Aufrufer weg ist', async () => {
  const { commands, start } = setup()
  const input = parse(sessionsStart.input, { kind: 'native', provider: 'fake', prompt: 'Hallo', request: 'eins' })
  const first = new AbortController()
  const one = commands.start(root, input, first.signal)
  const two = commands.start(root, input, new AbortController().signal)
  first.abort()
  expect(await one).toEqual({ reason: 'unavailable' })
  expect(await two).toHaveProperty('value.session')
  expect(start).toHaveBeenCalledOnce()
})

it('prüft den Terminalstart unabhängig von der Übergaberegel für native Chats', async () => {
  const app = setup()
  app.terminalAllowed.mockReturnValue(false)
  expect(await app.direct()).toMatchObject({ reason: 'permission-required' })
  expect(app.terminalAllowed).toHaveBeenCalledWith(root, root, undefined, 'fake')
  expect(app.ptys.spawned).toHaveLength(0)
})

it('lässt einen Aufruf ohne Fenster nicht am beaufsichtigten Start mitwarten', async () => {
  const app = setup()
  const input = parse(sessionsStart.input, { kind: 'terminal', provider: 'fake', prompt: 'Hallo', request: 'dieselbe' })
  const signal = new AbortController().signal
  const started = app.commands.start(root, input, signal, 'interactive', true)
  expect(await app.commands.start(root, input, signal, 'interactive', false)).toEqual({ reason: 'conflict' })
  expect(await started).toHaveProperty('value.session')
})
