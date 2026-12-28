import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { memoryAppData } from '@tests/fakes/app-data'
import { withDirectSessions } from '@src/main/sessions/direct-list'
import { expect, it, vi } from 'vitest'
import { createSessionOwnership } from '@src/main/providers'
import { createSessionRegister } from '@src/main/sessions'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createTerminals } from '@src/main/terminal'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakePtyPort } from '@tests/fakes/pty'
import { sid } from '@tests/fakes/session-id'

it('meldet Shell und direktes Terminal an dasselbe Register, ohne Eingabe oder Größenänderung', async () => {
  const root = absolutePath('/repo')
  const book = createSessionRegister(
    { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
    { error: vi.fn() }
  )
  const ownership = createSessionOwnership(book)
  const ptys = fakePtyPort()
  const scopes = createConnectionScopes(vi.fn())
  const page = fakePage(1)
  const command = { file: 'demo', args: [], env: {}, startMarker: null }
  const terminals = createTerminals({
    ownership,
    trackSession: book.terminal,
    sessionStarted: book.background,
    runtimeEnvironment: () => root,
    scopeOf: scopes.scopeOf,
    pty: ptys.port,
    log: { info: vi.fn() },
    attachSession: () => command
  })
  const size = { cols: 100, rows: 30 }
  try {
    terminals.openShell(page, 'shell', size, { command: { ...command, name: 'demo' }, cwd: root })
    const shell = ptys.last()
    shell.start()
    const id = sid('gemini')
    terminals.beginStart(page, root, 'posix')({ id, direct: true, directCommand: { command, cwd: root } })
    expect(
      await terminals.attachSession(id, size, page, {
        environment: root,
        lookUp: async () => undefined,
        check: async () => ({ id, command, cwd: root })
      })
    ).toEqual({ ok: true, attached: true })
    const direct = ptys.last()
    direct.start()
    await Promise.resolve()
    expect(ownership.reserve(id, 'agent')).toBeUndefined()
    expect(book.get(id)).toMatchObject({
      kind: 'terminal',
      holder: 'core',
      lifecycle: 'live',
      writer: { by: 'terminal' }
    })
    expect(book.snapshot().records.map((row) => row.kind)).toEqual(['shell', 'terminal'])
    book.shutdown()
    for (const pty of [shell, direct]) {
      expect(pty.written).toEqual([])
      expect(pty.resized).toEqual([])
      expect(pty.kills).toEqual([])
      pty.exit()
    }
    expect(book.snapshot().records.map((row) => row.reason)).toEqual(['exited', 'exited'])
  } finally {
    scopes.dispose()
    ptys.port.shutdown()
  }
})

it('hält die PTY nach Fensterschluss, übergibt den Puffer und lässt nur das neue Fenster schreiben', async () => {
  const root = absolutePath('/repo')
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const open = () => createSessionRegister(file, { error: vi.fn() })
  const book = open()
  const ptys = fakePtyPort()
  const scopes = createConnectionScopes(vi.fn())
  const first = fakePage(1),
    next = fakePage(2),
    stranger = fakePage(3)
  const command = { file: 'demo', args: [], env: {}, startMarker: null }
  const terminals = createTerminals({
    ownership: createSessionOwnership(book),
    trackSession: book.terminal,
    runtimeEnvironment: (page) => (page.id === stranger.id ? absolutePath('/other') : root),
    scopeOf: scopes.scopeOf,
    pty: ptys.port,
    log: { info: vi.fn() },
    attachSession: () => command
  })
  const size = { cols: 100, rows: 30 },
    id = sid('direct')
  try {
    terminals.beginStart(first, root, 'posix')({ id, direct: true, directCommand: { command, cwd: root } })
    const attach = (page: typeof first) =>
      terminals.attachSession(id, size, page, {
        environment: root,
        connection: page === first ? '11c32579-2b7c-42d7-9e97-181c3100ec84' : '555b2a25-1a71-4b13-83e4-4d40e5463299',
        lookUp: async () => undefined,
        check: async () => terminals.heldDirect(id, page) ?? { id, command, cwd: root }
      })
    await attach(first)
    const pty = ptys.last()
    pty.start()
    await Promise.resolve()
    const changed = vi.fn(() => book.get(id)?.lifecycle)
    const listener = terminals.onAttachmentsChanged(changed)
    scopes.endScopeOf(first)
    expect(changed).toHaveLastReturnedWith('detached')
    changed.mockClear()
    pty.output('weiter')
    expect(book.get(id)).toMatchObject({ lifecycle: 'detached', observers: [] })
    expect(withDirectSessions(book, [], root)).toMatchObject([{ id, location: 'app', status: 'running' }])
    expect(withDirectSessions(book, [], absolutePath('/other'))).toEqual([])
    expect(terminals.hasDirectSessions()).toBe(true)
    expect(terminals.directSessionIds()).toEqual([id])
    const transcript = { id, cwd: root, archived: true, lastActivity: 1234.567, status: 'ended' as const }
    book.project(root, transcript)
    await Promise.resolve()
    expect(book.get(id)?.lifecycle).toBe('detached')
    expect(withDirectSessions(book, [transcript], root)).toMatchObject([
      { id, archived: false, location: 'app', status: 'running', detached: true }
    ])
    await Promise.resolve()
    // Ein weiterer Kern sieht nach einem Absturz nur den gespeicherten Stand, keinen Prozessnachweis.
    const restarted = open()
    expect(restarted.get(id)).toMatchObject({ lifecycle: 'unclear', observers: [] })
    const [unknown] = withDirectSessions(restarted, [], root)
    expect(unknown).toMatchObject({ id, unclear: true, title: expect.stringContaining('repo') })
    expect(unknown?.location).toBeUndefined()
    expect(unknown?.status).toBeUndefined()
    expect(withDirectSessions(restarted, [], root, new Set([id]))).toEqual([])
    expect(createSessionOwnership(restarted).reserve(id, 'resume')).toBeUndefined()
    expect(restarted.project(root, transcript)).toMatchObject({ unclear: true, status: undefined })
    expect(restarted.get(id)?.lifecycle).toBe('unclear')
    expect(createSessionOwnership(restarted).reserve(id, 'resume')).toBeUndefined()
    restarted.finish(id, 'exited')
    expect(restarted.get(id)?.lifecycle).toBe('ended')
    expect(withDirectSessions(restarted, [], root)).toEqual([])
    expect(pty.written).toEqual([])
    expect(terminals.heldDirect(id, stranger)).toBeUndefined()
    expect(pty.kills).toEqual([])
    expect(pty.resized).toEqual([])
    expect(await attach(next)).toEqual({ ok: true, attached: true })
    expect(changed).toHaveLastReturnedWith('live')
    listener.dispose()
    expect(next.send).toHaveBeenCalledWith(
      'terminal.data',
      expect.objectContaining({ phase: 'replay', data: 'weiter' })
    )
    expect(book.get(id)).toMatchObject({ lifecycle: 'live', observers: [next.id] })
    expect(withDirectSessions(book, [transcript], root)[0]?.detached).toBeUndefined()
    expect(await attach(first)).toEqual({ ok: true, attached: false })
    terminals.write(
      { kind: 'session', sessionId: id, connection: '11c32579-2b7c-42d7-9e97-181c3100ec84' },
      'alt',
      first
    )
    terminals.write({ kind: 'session', sessionId: id, connection: '555b2a25-1a71-4b13-83e4-4d40e5463299' }, 'neu', next)
    expect(pty.written).toEqual(['neu'])
    expect(ptys.spawned).toHaveLength(1)
    pty.exit()
  } finally {
    scopes.dispose()
    ptys.port.shutdown()
  }
})

it.each(['open-failed', 'host-lost'] as const)(
  'gibt den Schreiber nur bei bewiesenem Fehlstart frei (%s)',
  async (kind) => {
    const root = absolutePath('/repo')
    const book = createSessionRegister(
      { read: () => ({ ok: true, value: undefined }), update: () => ({ ok: true }) },
      { error: vi.fn() }
    )
    const ownership = createSessionOwnership(book)
    const ptys = fakePtyPort({ startedAtOnce: false })
    const scopes = createConnectionScopes(vi.fn())
    const command = { file: 'demo', args: [], env: {}, startMarker: null }
    const terminals = createTerminals({
      ownership,
      trackSession: book.terminal,
      scopeOf: scopes.scopeOf,
      pty: ptys.port,
      log: { info: vi.fn() },
      attachSession: () => command
    })
    const id = sid('start')
    try {
      const started = terminals.startCoreDirect({ id, environment: root, cwd: root, command })
      ptys.last().exit(kind === 'open-failed' ? { kind, error: 'Fehler' } : { kind })
      expect(await started).toBe(false)
      expect(book.get(id)?.lifecycle).toBe(kind === 'open-failed' ? 'ended' : 'unclear')
      const next = ownership.reserve(id, 'resume')
      expect(!!next).toBe(kind === 'open-failed')
      next?.release(true)
    } finally {
      scopes.dispose()
      ptys.port.shutdown()
    }
  }
)
