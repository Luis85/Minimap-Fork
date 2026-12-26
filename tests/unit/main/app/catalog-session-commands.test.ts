import { expect, it, vi, onTestFinished } from 'vitest'
import { parse } from 'valibot'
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
function setup() {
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
  const accountStop = vi.fn<() => 'account-off' | undefined>()
  const native = testSessions(
    nativeAppData(),
    provider,
    folders,
    undefined,
    undefined,
    createSessionOwnership(book),
    [],
    { sessionRegister: book, accountStop }
  )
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
      files: memoryFiles({ README: 'hi' }),
      worktrees: {
        ...noWorktrees(),
        rootsOf: () => ['/tree'],
        create: vi.fn().mockResolvedValue({ path: '/tree' }),
        prepare
      }
    },
    native,
    book,
    folders,
    providers: {
      resolve: (instanceId) => ({
        instanceId,
        native: provider,
        terminal:
          instanceId === 'claude'
            ? { strategy: 'background', jobs: vi.fn() as never, availability: vi.fn() }
            : { strategy: 'direct', launch: vi.fn(), availability: vi.fn() }
      })
    },
    terminals: { closeTerminal: vi.fn(), isDirectTerminal: () => false },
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
  return { commands, book, launch, start, accountStop, sessionHistory, prepare, link, run }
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
it('übergibt den Prompt beim Hintergrundstart als Argument und verweigert direkte Starts ohne Fenster', async () => {
  const { launch, run } = setup()
  expect(await launch(undefined, { kind: 'terminal' })).toEqual({ reason: 'no-window' })
  expect(run).not.toHaveBeenCalled()
  expect(await launch(undefined, { kind: 'terminal', provider: 'claude' })).toMatchObject({
    value: { session: 'background' }
  })
  expect(run.mock.calls.flat()).toContainEqual(['--bg', '--', 'Hallo '])
})
