import { expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { createAgentApiGate } from '@src/main/agent-api'
import { sessionHandlers } from '@src/main/agent-api/sessions/handlers'
import { commitTurns, createSessionRegister } from '@src/main/sessions'
import { createCommitSuggest } from '@src/main/git'
import type { CliCalls } from '@src/main/ports/agent-cli'
import { sessionsList, sessionsWatch, sessionsGet, sessionsRead } from '@src/shared/agent-api/operations/read-sessions'
import { instanceId } from '@src/shared/sessions/provider-target'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { owner, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const account = parse(instanceId, 'claude:arbeit')
function setup(start: CliCalls['start']) {
  const register = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const stopIn = vi.fn<() => 'account-off' | undefined>(() => undefined)
  const suggest = createCommitSuggest({
    platform: 'posix',
    files: { kind: async (path) => (path === '/u/.git' ? 'directory' : undefined), readText: async () => undefined },
    cli: fakeGitCli({ stagedDiff: gitOutput('+privater Diff') }),
    promptText: catalogueTexts('de'),
    commitTurns: commitTurns(register, { pipes: true, start }, { of: () => account, stopIn }, { now: () => 1_000 })
  })
  return { register, stopIn, run: () => suggest.suggest(U, 1, 1), stop: () => suggest.cancel(1, 1) }
}

it('führt einen zeitlich begrenzten Turn und lässt die Liste des Fensters währenddessen und danach unverändert', async () => {
  const ready = deferred<void>()
  const done = deferred<void>()
  const start = vi.fn<CliCalls['start']>(async (_path, _request, _options, stdout) => {
    ready.resolve()
    await done.promise
    stdout('```\nVorschlag\n```')
    return { exitCode: 0, stderr: '' }
  })
  const { register, run } = setup(start)
  const pending = run()
  await ready.promise
  expect(start).toHaveBeenCalledWith(
    'claude.commit-suggestion',
    expect.objectContaining({ input: { kind: 'stdin-text', value: expect.stringContaining('+privater Diff') } }),
    expect.objectContaining({ cwd: U, deadline: 61_000 }),
    expect.any(Function)
  )
  expect(register.snapshot().records).toMatchObject([
    {
      source: 'harness',
      origin: { singleTurn: 'commit' },
      backend: { provider: account },
      lifecycle: 'live',
      activity: 'running'
    }
  ])
  const list = async () => ({ revision: 17, sessions: [] })
  const gate = createAgentApiGate({
    operations: [sessionsList, sessionsRead, sessionsWatch, sessionsGet] as const,
    handlers: sessionHandlers({ register, list, history: async () => [], refresh: async () => {} }),
    access: { check: () => ({ ok: true, level: 'see' }) }
  })
  const read = () =>
    gate.forWindow.answer({ operation: 'sessions.list', input: { details: true, limit: 1 }, caller: owner })
  expect(await read()).toMatchObject({ value: { sessions: [], list: await list() } })
  done.resolve()
  expect(await pending).toEqual({ ok: true, message: 'Vorschlag' })
  expect(await read()).toMatchObject({ value: { sessions: [], list: await list() } })
  const { records } = register.snapshot()
  expect(records).toMatchObject([{ lifecycle: 'ended', reason: 'exited' }])
  expect(JSON.stringify(records)).not.toMatch(/privater Diff|Vorschlag/)
  register.dispose()
})

it.each([
  ['timeout', 'timeout'],
  ['unsupported', 'claude-missing'],
  ['flag-unknown', 'failed'],
  ['canceled', 'cancelled']
] as const)('schließt den Lauf bei %s mit dem bisherigen Fehler ab', async (reason, expected) => {
  const start = vi.fn<CliCalls['start']>(async () => ({ reason }))
  const { run, register } = setup(start)
  expect(await run()).toEqual({ ok: false, reason: expected })
  expect(start).toHaveBeenCalledTimes(1)
  expect(register.snapshot().records).toMatchObject([
    { lifecycle: 'ended', reason: reason === 'canceled' ? 'stopped' : 'failed' }
  ])
  register.dispose()
})

it('verwirft eine verspätete Antwort nach Abbruch', async () => {
  const { register, run, stop } = setup(async (_path, _request, _options, stdout) => {
    stop()
    stdout('zu spät')
    return { exitCode: 0, stderr: '' }
  })
  expect(await run()).toEqual({ ok: false, reason: 'cancelled' })
  expect(register.snapshot().records).toMatchObject([{ reason: 'stopped' }])
  register.dispose()
})

it('übermittelt nach dem Entzug des Kontos beim Lesen keinen Diff', async () => {
  const start = vi.fn<CliCalls['start']>()
  const { register, stopIn, run } = setup(start)
  stopIn.mockReturnValueOnce(undefined).mockReturnValue('account-off')
  expect(await run()).toEqual({ ok: false, reason: 'account-off' })
  expect(start).not.toHaveBeenCalled()
  expect(register.snapshot().records).toMatchObject([{ reason: 'failed' }])
  register.dispose()
})
