import { expect, it, vi, onTestFinished } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createTerminals } from '@src/main/terminal'
import { fakePtyPort } from '@tests/fakes/pty'
import { createNativeFolders } from '@src/main/git'
import { parse } from 'valibot'
import { catalogSessionCommands } from '@src/main/app/catalog-session-commands'
import { createSessionRegister } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { dependencies, noWorktrees } from '../sessions/new-session-fakes'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/repo')
function setup(blocked = false) {
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const provider = fakeNativeProvider('complete')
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
    launch: async (_path: string, _options: unknown, prompt?: string) => ({
      value: { file: 'demo', args: ['--', prompt ?? ''], env: { A: 'B' }, startMarker: null }
    })
  }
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
  const commands = catalogSessionCommands({
    dependencies: {
      ...base,
      platform: { id: 'linux' },
      terminals,
      files: memoryFiles({ README: 'hi' }),
      worktrees: {
        ...noWorktrees(),
        rootsOf: () => ['/tree'],
        create: vi.fn().mockResolvedValue({ path: '/tree' }),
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
          instanceId === 'claude' ? { strategy: 'background', jobs: vi.fn() as never, availability: vi.fn() } : terminal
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
    run,
    link,
    prepare,
    commands,
    book,
    launch,
    start,
    accountStop,
    sessionHistory,
    direct,
    ptys,
    terminals,
    folders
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
it('öffnet bei gesperrtem Helfer keine zweite PTY und meldet keinen Start', async () => {
  const { direct, ptys } = setup(true)
  const result = direct()
  await vi.waitFor(() => expect(ptys.spawned).toHaveLength(1))
  ptys.last().exit({ kind: 'host-lost', restartBlocked: true })
  expect(await result).toEqual({ reason: 'unavailable' })
  expect(ptys.spawned).toHaveLength(1)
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
it('vergibt bei gleichzeitigem Start genau eine PTY', async () => {
  const { direct, ptys } = setup()
  const results = await Promise.all([direct(), direct()])
  expect(results.filter((result) => 'value' in result)).toHaveLength(1)
  expect(results).toContainEqual({ reason: 'session-busy' })
  expect(ptys.spawned).toHaveLength(1)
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
it('übergibt den Prompt beim Hintergrundstart als Argument', async () => {
  const { launch, run } = setup()
  expect(run).not.toHaveBeenCalled()
  expect(await launch(undefined, { kind: 'terminal', provider: 'claude' })).toMatchObject({
    value: { session: 'background' }
  })
  expect(run.mock.calls.flat()).toContainEqual(['--bg', '--', 'Hallo '])
})
