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
import { absolutePath } from '@src/shared/brands'
import { sessionsWithFakes } from '@tests/fakes/sessions'
import { sid } from '@tests/fakes/session-id'
import { owner, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const account = parse(instanceId, 'claude:arbeit')
function setup(start: CliCalls['start'], folder = U) {
  const register = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const stopIn = vi.fn<import('@src/main/ports/unattended-account').UnattendedAccount['stopIn']>(() => undefined)
  const allows = vi.fn<Parameters<typeof commitTurns>[3]>(() => true)
  const suggest = createCommitSuggest({
    platform: 'posix',
    files: { kind: async (path) => (path === '/u/.git' ? 'directory' : undefined), readText: async () => undefined },
    cli: fakeGitCli({ stagedDiff: gitOutput('+privater Diff') }),
    promptText: catalogueTexts('de'),
    commitTurns: commitTurns(register, { pipes: true, start }, { of: () => account, stopIn }, allows, {
      now: () => 1_000
    })
  })
  return { register, stopIn, allows, run: () => suggest.suggest(folder, 1, 1), stop: () => suggest.cancel(1, 1) }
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
  const existing = sid('bestehend')
  const { sessions } = sessionsWithFakes(
    undefined,
    async () => [{ sessionId: existing, cwd: U, summary: 'Bestehender Chat', lastModified: 1 }],
    { sessionRegister: register }
  )
  const gate = createAgentApiGate({
    operations: [sessionsList, sessionsRead, sessionsWatch, sessionsGet] as const,
    handlers: sessionHandlers({
      register,
      list: sessions.environmentList,
      history: async () => [],
      refresh: async () => {}
    }),
    access: { check: () => ({ ok: true, level: 'see' }) }
  })
  const read = () =>
    gate.forWindow.answer({ operation: 'sessions.list', input: { details: true, limit: 1 }, caller: owner })
  expect(await read()).toMatchObject({ value: { sessions: [], list: { sessions: [{ id: existing }] } } })
  done.resolve()
  expect(await pending).toEqual({ ok: true, message: 'Vorschlag' })
  expect(await read()).toMatchObject({ value: { sessions: [], list: { sessions: [{ id: existing }] } } })
  const { records } = register.snapshot()
  expect(records).toHaveLength(2)
  expect(records.find((row) => row.id === existing)).toMatchObject({ source: 'provider-poll' })
  expect(records.find((row) => row.origin.singleTurn === 'commit')).toMatchObject({
    lifecycle: 'ended',
    reason: 'exited'
  })
  expect(JSON.stringify(records)).not.toMatch(/privater Diff|Vorschlag/)
  sessions.dispose()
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
  const evaluation = vi.spyOn(register, 'evaluate')
  expect(await run()).toEqual({ ok: false, reason: expected })
  expect(evaluation.mock.calls[0]?.[1].limits).toEqual(reason === 'timeout' ? ['time'] : [])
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

it('führt den Vorschlag im Repository und ordnet ihn dem geöffneten Unterordner zu', async () => {
  const folder = absolutePath('/u/sub')
  const { register, stopIn, run } = setup(async (_path, _request, options, stdout) => {
    expect(options.cwd).toBe(U)
    expect(await options.beforeInput?.(1, Promise.resolve())).toBe(true)
    stdout('Vorschlag')
    return { exitCode: 0, stderr: '' }
  }, folder)
  expect(await run()).toEqual({ ok: true, message: 'Vorschlag' })
  expect(stopIn.mock.calls).toEqual([
    [folder, account],
    [folder, account, U],
    [folder, account, U]
  ])
  expect(register.snapshot().records).toMatchObject([{ place: { environment: folder, cwd: U } }])
  register.dispose()
})

it.each(['account-off', 'project-unknown', 'cancelled'] as const)(
  'verweigert das erste Byte bei %s nach dem Prozessstart und behält den Grund',
  async (reason) => {
    const { register, stopIn, run, stop } = setup(async (_path, _request, options) => {
      if (reason === 'cancelled') stop()
      else stopIn.mockReturnValue(reason)
      expect(await options.beforeInput?.(1, Promise.resolve())).toBe(false)
      return { reason: 'canceled' }
    })
    expect(await run()).toEqual({ ok: false, reason })
    expect(register.snapshot().records).toMatchObject([{ reason: reason === 'cancelled' ? 'stopped' : 'failed' }])
    register.dispose()
  }
)

it('sperrt den Turn bei ausgeschaltetem Anbieter schon vor dem Lesen des Diffs', async () => {
  const start = vi.fn<CliCalls['start']>()
  const { register, allows, run } = setup(start)
  allows.mockReturnValue(false)
  expect(await run()).toEqual({ ok: false, reason: 'account-off' })
  expect(allows).toHaveBeenCalledWith(U, { instanceId: account, kind: 'turn', autonomous: true }, undefined)
  expect(start).not.toHaveBeenCalled()
  expect(register.snapshot().records).toEqual([])
  register.dispose()
})

it('beachtet nach dem Lesen auch die Regeln des Repositorys über dem geöffneten Ordner', async () => {
  const start = vi.fn<CliCalls['start']>()
  const folder = absolutePath('/u/sub')
  const { register, allows, run } = setup(start, folder)
  allows.mockImplementation((_root, _use, cwd) => cwd !== U)
  expect(await run()).toEqual({ ok: false, reason: 'account-off' })
  expect(allows).toHaveBeenLastCalledWith(folder, { instanceId: account, kind: 'turn', autonomous: true }, U)
  expect(start).not.toHaveBeenCalled()
  register.dispose()
})

it('prüft vor dem ersten Byte erneut, ob die lokalen Regeln Claude erlauben', async () => {
  const { register, allows, run } = setup(async (_path, _request, options) => {
    allows.mockReturnValue(false)
    expect(await options.beforeInput?.(1, Promise.resolve())).toBe(false)
    return { reason: 'canceled' }
  })
  expect(await run()).toEqual({ ok: false, reason: 'account-off' })
  expect(register.snapshot().records).toMatchObject([{ reason: 'failed' }])
  register.dispose()
})
