import { expect, it, vi } from 'vitest'
import { newSession } from '@src/shared/contract/new-session'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeNewSession, type NewSessionRouteDependencies } from '@src/main/ipc/routes/new-session'
import { routeHarness } from '@tests/support/route-harness'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { terminalGate } from './terminal-gate'
import { fakePage } from '@tests/fakes/connection'
import { absolutePath } from '@src/shared/brands'
import { createNativeFolders } from '@src/main/git'
import type { DirectCommand } from '@src/main/terminal'

const root = absolutePath('/repo')
const request = { name: '', folder: '', providerId: 'gemini', prompt: 'Hallo', remember: false } as const

function realWriters(dispose: () => void) {
  return createNativeFolders({
    platform: 'darwin',
    linked: async () => [],
    realPath: async (path) => path,
    directoryId: async (path) => path,
    reserve: () => ({ dispose }),
    occupied: async () => () => false
  })
}

function directDialog() {
  const scopes = createConnectionScopes(vi.fn())
  const kind = vi.fn(async () => 'folder')
  const registry = { environmentOf: () => ({ path: '/repo' }) }
  const done = Object.assign(vi.fn<(session?: { directCommand?: DirectCommand }) => void>(), { hold: vi.fn() })
  const beginStart = vi.fn(() => done)
  const gate = terminalGate()
  const answer = vi.spyOn(gate, 'answer')
  const dispose = vi.fn()
  const folders = realWriters(dispose)
  const claimWriter = vi.spyOn(folders, 'claimWriter')
  const terminalAllowed = vi.fn(() => true)
  const startCommand = vi.fn(async (_input: Record<string, unknown>) => ({
    ok: true as const,
    value: { file: '/opt/homebrew/bin/agy', args: [], env: {}, startMarker: null }
  }))
  const dependencies = {
    registry,
    operations: { registry, gate, scopeOf: scopes.scopeOf },
    checkout: { nativeSessions: folders },
    terminalAllowed,
    cli: {},
    platform: { id: 'darwin' },
    files: { kind },
    sessionChoices: {
      load: () => ({ value: { folder: '', model: 'sonnet' } }),
      save: vi.fn()
    },
    settings: { get: () => 'claude' },
    providersStatus: {
      status: () => ({
        providers: [
          { id: 'claude', state: 'unavailable' },
          { id: 'gemini', state: 'ready' }
        ],
        anyReady: true
      })
    },
    directTerminalFor: (providerId?: string) =>
      providerId === 'gemini'
        ? {
            startCommand,
            resumeCommand: vi.fn()
          }
        : undefined,
    terminals: { beginStart },
    worktrees: {
      rootsOf: () => [],
      locationFolderOf: () => undefined,
      agentWorktreeOf: vi.fn(),
      reserveShellFolder: async () => ({ dispose: vi.fn() }),
      reserveWorktreeShell: async () => ({ dispose: vi.fn() })
    }
  } as unknown as NewSessionRouteDependencies

  const route = routeHarness<Page>((router) => routeNewSession(router, dependencies))
  const page = { ...fakePage(1), isClosed: () => false, send: vi.fn() } as unknown as Page

  const start = (requestId = 2, quick = false) =>
    route.call(newSession.start, { requestId, ...(!quick && { request }) }, page)
  const cancel = () => route.call(newSession.cancel, { requestId: 2 }, page)
  const automatic = () => folders.claimWriter(root, root, { kind: 'automatic' })
  function reservation() {
    const held = done.mock.calls[0]?.[0]?.directCommand?.reservation
    if (!held) throw Error('Reservierung fehlt am direkten Befehl')
    return held
  }
  return {
    start,
    kind,
    reload: () => scopes.endScopeOf(page, 'reload'),
    cancel,
    automatic,
    reservation,
    terminalAllowed,
    answer,
    page,
    beginStart,
    done,
    claimWriter,
    dispose,
    startCommand
  }
}

it.each(['Schnellstart', 'Dialog', 'Tor verweigert', 'Abbruch'])(
  'führt einen direkten Start über sessions.start (%s)',
  async (mode) => {
    const { start, cancel, answer, page, beginStart, done, claimWriter, dispose, startCommand, reservation } =
      directDialog()
    if (mode === 'Tor verweigert') answer.mockResolvedValueOnce({ reason: 'unavailable' })
    const quick = mode === 'Schnellstart'
    const pending = start(2, quick)
    if (!quick) expect(beginStart).toHaveBeenCalledOnce()
    if (mode === 'Abbruch') await cancel()
    const result = await pending
    expect(answer).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        operation: 'sessions.start',
        caller: expect.objectContaining({ environment: '/repo', window: page.id }),
        input: { kind: 'terminal', provider: 'gemini', prompt: quick ? '' : 'Hallo', directory: '' }
      })
    )
    expect(beginStart).toHaveBeenCalledBefore(answer)
    expect(done).toHaveBeenCalledOnce()
    if (mode === 'Tor verweigert' || mode === 'Abbruch') {
      expect(result).toMatchObject({ ok: false })
      expect(done).toHaveBeenCalledWith()
      expect(claimWriter).not.toHaveBeenCalled()
      expect(startCommand).not.toHaveBeenCalled()
      return
    }
    expect(result).toMatchObject({ ok: true })
    expect(done).toHaveBeenCalledWith(
      expect.objectContaining({
        direct: true,
        directCommand: expect.objectContaining({ instanceId: 'gemini' })
      })
    )
    expect(claimWriter).toHaveBeenCalledOnce()
    expect(dispose).not.toHaveBeenCalled()
    const held = reservation()
    expect(held.current()).toBe(true)
    held.dispose()
    expect(dispose).toHaveBeenCalledOnce()
    expect(startCommand).toHaveBeenCalledOnce()
    expect(startCommand.mock.calls[0]?.[0]).toMatchObject({ providerId: 'gemini' })
    expect(startCommand.mock.calls[0]?.[0]).not.toHaveProperty('model')
  }
)

async function expectFree(automatic: ReturnType<typeof directDialog>['automatic']) {
  const next = await automatic()
  if ('reason' in next) throw Error(next.reason)
  next.value.dispose()
}

it('sperrt bis zum Anhängen einen zweiten Dialog und unbeaufsichtigte Schreiber', async () => {
  const { start, automatic, reservation, dispose, startCommand } = directDialog()
  expect(await start()).toMatchObject({ ok: true })
  expect(await start(3)).toMatchObject({ ok: false, failure: { kind: 'busy' } })
  expect(await automatic()).toEqual({ reason: 'busy' })
  expect(startCommand).toHaveBeenCalledOnce()
  expect(dispose).not.toHaveBeenCalled()
  reservation().dispose()
  expect(dispose).toHaveBeenCalledOnce()
  await expectFree(automatic)
})

it('erkennt den Widerruf des Terminalrechts am wartenden Befehl', async () => {
  const { start, reservation, terminalAllowed, dispose } = directDialog()
  expect(await start()).toMatchObject({ ok: true })
  const held = reservation()
  expect(held.current()).toBe(true)
  terminalAllowed.mockReturnValue(false)
  expect(held.current()).toBe(false)
  held.dispose()
  expect(dispose).toHaveBeenCalledOnce()
})

it('gibt bei Abbruch während der Befehlsvorbereitung den Ordner ohne Übergabe frei', async () => {
  const { start, startCommand, cancel, done, dispose, automatic } = directDialog()
  const build = startCommand.getMockImplementation()!
  startCommand.mockImplementationOnce(async (input) => {
    await cancel()
    return build(input)
  })
  expect(await start()).toMatchObject({ ok: false })
  expect(startCommand).toHaveBeenCalledOnce()
  expect(done).toHaveBeenCalledExactlyOnceWith()
  expect(dispose).toHaveBeenCalledOnce()
  await expectFree(automatic)
})

it.each(['Abbruch', 'Neuladen'])(
  'verwirft den Schnellstart schon während der Prüfung des gemerkten Ordners (%s)',
  async (mode) => {
    const { start, kind, cancel, reload, beginStart, answer, claimWriter, startCommand, reservation } = directDialog()
    let release!: () => void
    const wait = new Promise<void>((resolve) => {
      release = resolve
    })
    kind.mockImplementationOnce(async () => {
      await wait
      return 'folder'
    })
    const result = start(2, true)
    expect(kind).toHaveBeenCalledOnce()
    if (mode === 'Abbruch') await cancel()
    else reload()
    release()
    expect(await result).toMatchObject({ ok: false, failure: { kind: 'gone' } })
    expect(beginStart).not.toHaveBeenCalled()
    expect(answer).not.toHaveBeenCalled()
    expect(claimWriter).not.toHaveBeenCalled()
    expect(startCommand).not.toHaveBeenCalled()
    expect(await start(2, true)).toMatchObject({ ok: true })
    reservation().dispose()
  }
)
