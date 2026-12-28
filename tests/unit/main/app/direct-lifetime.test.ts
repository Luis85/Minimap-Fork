import { expect, it, vi } from 'vitest'
import { lastWindowQuit } from '@src/main/app/window-lifecycle'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createEvents } from '@src/main/page/event-sink'
import { createSessionOwnership } from '@src/main/providers'
import { createTerminals } from '@src/main/terminal'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakePtyPort } from '@tests/fakes/pty'
import { sid } from '@tests/fakes/session-id'

function setup() {
  const scopes = createConnectionScopes(vi.fn())
  const { events, localEvents } = createEvents(scopes.scopeOf, vi.fn(), { deliver: vi.fn() })
  const ptys = fakePtyPort()
  const page = fakePage(1)
  const cwd = absolutePath('/repo')
  const command = { file: 'demo', args: [], env: {}, startMarker: null }
  const terminals = createTerminals({
    events,
    ownership: createSessionOwnership(),
    scopeOf: scopes.scopeOf,
    runtimeEnvironment: () => cwd,
    attachSession: () => command,
    log: { info: vi.fn() },
    pty: ptys.port
  })
  const request = vi.fn<(cancelled?: () => void) => void>()
  const allowed = vi.fn(() => true)
  const hasOpenWindow = vi.fn(() => false)
  const quit = lastWindowQuit({ localEvents, terminals, allowed, hasOpenWindow, request })
  async function start(name: string) {
    const id = sid(name)
    terminals.beginStart(page, cwd, 'posix')({ id, direct: true, directCommand: { command, cwd } })
    const reply = await terminals.attachSession(id, { cols: 80, rows: 24 }, page, {
      environment: cwd,
      connection: '11c32579-2b7c-42d7-9e97-181c3100ec84',
      lookUp: async () => undefined,
      check: async () => ({ id, command, cwd })
    })
    expect(reply).toMatchObject({ ok: true, attached: true })
    const child = ptys.last()
    child.start()
    return child
  }
  function close() {
    page.close()
    scopes.endScopeOf(page)
    quit.lastWindowClosed()?.()
  }
  function dispose() {
    quit.dispose()
    scopes.dispose()
    ptys.port.shutdown()
  }
  function keepRunning() {
    const cancelled = request.mock.calls[0]?.[0]
    if (!cancelled) throw new Error('Die Rückfrage fehlt.')
    cancelled()
  }
  return { allowed, hasOpenWindow, request, start, close, dispose, keepRunning }
}

it('fragt beim letzten Fenster und beendet nach „weiterlaufen“ erst beim Ende der letzten direkten PTY', async () => {
  const app = setup()
  try {
    const one = await app.start('eins')
    const two = await app.start('zwei')
    app.close()
    expect(app.request).toHaveBeenCalledExactlyOnceWith(expect.any(Function))
    app.keepRunning()
    app.request.mockClear()
    one.exit()
    await Promise.resolve()
    expect(app.request).not.toHaveBeenCalled()
    two.exit()
    await Promise.resolve()
    expect(app.request).toHaveBeenCalledOnce()
  } finally {
    app.dispose()
  }
})

it.each(['neues Fenster', 'anderer Haltegrund'] as const)(
  'prüft vor dem nachgeholten Beenden erneut: %s',
  async (reason) => {
    const app = setup()
    try {
      const pty = await app.start('eins')
      app.close()
      app.keepRunning()
      app.request.mockClear()
      pty.exit()
      if (reason === 'neues Fenster') app.hasOpenWindow.mockReturnValue(true)
      else app.allowed.mockReturnValue(false)
      await Promise.resolve()
      expect(app.request).not.toHaveBeenCalled()
    } finally {
      app.dispose()
    }
  }
)

it('fragt nicht doppelt, wenn die direkte PTY während der Rückfrage endet', async () => {
  const app = setup()
  try {
    const pty = await app.start('eins')
    app.close()
    pty.exit()
    await Promise.resolve()
    expect(app.request).toHaveBeenCalledOnce()
    app.keepRunning()
    await Promise.resolve()
    expect(app.request).toHaveBeenCalledTimes(2)
    expect(app.request.mock.calls[1]).toEqual([])
  } finally {
    app.dispose()
  }
})

it('beendet ohne direkte PTY sofort beim letzten Fenster', () => {
  const app = setup()
  try {
    app.close()
    expect(app.request).toHaveBeenCalledOnce()
  } finally {
    app.dispose()
  }
})

it('merkt bei einem bereits gehaltenen Kern kein automatisches Beenden vor', async () => {
  const app = setup()
  try {
    const pty = await app.start('eins')
    app.allowed.mockReturnValue(false)
    app.close()
    app.allowed.mockReturnValue(true)
    pty.exit()
    await Promise.resolve()
    expect(app.request).not.toHaveBeenCalled()
  } finally {
    app.dispose()
  }
})
