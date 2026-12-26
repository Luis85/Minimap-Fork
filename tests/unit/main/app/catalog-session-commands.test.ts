import { expect, it, vi, onTestFinished } from 'vitest'
import { parse } from 'valibot'
import { catalogSessionCommands } from '@src/main/app/catalog-session-commands'
import { createSessionRegister, type NewSessionDependencies } from '@src/main/sessions'
import { createSessionOwnership } from '@src/main/providers'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'

const root = absolutePath('/repo')
function setup() {
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const provider = fakeNativeProvider('complete')
  const folders = fakeNativeFolders()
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
  const commands = catalogSessionCommands({
    dependencies: {
      platform: { id: 'linux' },
      files: memoryFiles({ README: 'hi' })
    } as unknown as NewSessionDependencies,
    native,
    book,
    folders,
    providers: { resolve: () => ({ instanceId: 'fake', native: provider }) },
    terminals: { closeTerminal: vi.fn(), isDirectTerminal: () => false },
    rename: {} as Parameters<typeof catalogSessionCommands>[0]['rename'],
    sessions: { sessionHistory, cwdInEnvironment: async () => root },
    pulls: () => undefined,
    promptText: catalogueTexts('de')
  })
  const launch = (source?: string) =>
    commands.start(
      root,
      parse(sessionsStart.input, { kind: 'native', provider: 'fake', prompt: 'Hallo', source }),
      new AbortController().signal
    )
  return { commands, book, launch, start, accountStop, sessionHistory }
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
