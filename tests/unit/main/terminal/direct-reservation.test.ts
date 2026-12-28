import { afterEach, expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createSessionOwnership } from '@src/main/providers'
import { directReservation } from '@src/main/sessions/direct-reservation'
import { createTerminals } from '@src/main/terminal'
import { RECONNECT_WITHIN_MS } from '@src/shared/terminal/terminal-lifecycle'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakePtyPort } from '@tests/fakes/pty'
import { sid } from '@tests/fakes/session-id'

const id = sid('gemini')
const root = absolutePath('/repo')
const command = { file: 'demo', args: [], env: {}, startMarker: null }

function setup() {
  const page = fakePage(1)
  const scopes = createConnectionScopes(vi.fn())
  const ptys = fakePtyPort({ startedAtOnce: false })
  const ownership = createSessionOwnership()
  const terminals = createTerminals({
    ownership,
    attachSession: () => command,
    pty: ptys.port,
    log: { info: vi.fn() },
    scopeOf: scopes.scopeOf
  })
  const dispose = vi.fn()
  const reservation = directReservation(() => true)
  reservation.hold({ dispose })
  const done = terminals.beginStart(page, root, 'posix')
  const complete = () => done({ id, direct: true, directCommand: { command, cwd: root, reservation } })
  const take = () => terminals.takeDirectCommand(id, page)
  return { page, scopes, ptys, ownership, terminals, dispose, reservation, complete, take }
}

afterEach(() => vi.useRealTimers())

it.each(['Ablauf', 'Fensterschluss', 'Neuladen'])('gibt Ordner und Session frei bei %s', (reason) => {
  vi.useFakeTimers()
  const { page, scopes, ownership, complete, take, dispose, ptys } = setup()
  complete()
  expect(ownership.reserve(id, 'other')).toBeUndefined()
  vi.advanceTimersByTime(RECONNECT_WITHIN_MS - 1)
  expect(dispose).not.toHaveBeenCalled()
  if (reason === 'Ablauf') vi.advanceTimersByTime(1)
  else if (reason === 'Neuladen') scopes.endScopeOf(page, 'reload')
  else scopes.endScopeOf(page)
  expect(take()).toBeUndefined()
  expect(ownership.reserve(id, 'other')).toBeDefined()
  expect(ptys.spawned).toHaveLength(0)
  scopes.dispose()
  vi.advanceTimersByTime(RECONNECT_WITHIN_MS)
  expect(dispose).toHaveBeenCalledOnce()
})

it('übergibt einen verspäteten Befehl nicht an die neu geladene Seite', () => {
  const { page, scopes, complete, take, dispose } = setup()
  scopes.endScopeOf(page, 'reload')
  complete()
  expect(take()).toBeUndefined()
  expect(dispose).toHaveBeenCalledOnce()
  scopes.dispose()
})

it('hält die Belegung über das Anhängen und teilt erst nach bestätigtem Start', async () => {
  const { page, scopes, complete, take, dispose, ptys, terminals, reservation } = setup()
  complete()
  try {
    expect(
      await terminals.attachSession(id, { cols: 80, rows: 24 }, page, {
        environment: root,
        lookUp: async () => undefined,
        check: async () => ({ id, ...take()!, environment: root })
      })
    ).toEqual({ ok: true, attached: true })
    expect(reservation.current()).toBe(false)
    expect(reservation.canShare()).toBe(false)
    expect(dispose).not.toHaveBeenCalled()
    ptys.last().start()
    await Promise.resolve()
    expect(reservation.canShare()).toBe(true)
    expect(dispose).not.toHaveBeenCalled()
    ptys.last().exit()
    expect(reservation.canShare()).toBe(false)
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    scopes.dispose()
    ptys.port.shutdown()
  }
})

it('behält den Befehl, während das Anhängen auf den Start eines anderen Fensters wartet', async () => {
  vi.useFakeTimers()
  const { page, scopes, complete, take, dispose, ptys, terminals } = setup()
  complete()
  try {
    const unblock = terminals.beginStart(fakePage(2), root, 'posix')
    const attach = terminals.attachSession(id, { cols: 80, rows: 24 }, page, {
      environment: root,
      lookUp: async () => undefined,
      check: async () => ({ id, ...take()!, environment: root })
    })
    vi.advanceTimersByTime(RECONNECT_WITHIN_MS + 1)
    expect(dispose).not.toHaveBeenCalled()
    unblock()
    expect(await attach).toEqual({ ok: true, attached: true })
    expect(ptys.spawned).toHaveLength(1)
  } finally {
    scopes.dispose()
    ptys.port.shutdown()
  }
})

it('lässt nach abgelehntem Anhängen nur die restliche Frist weiterlaufen', async () => {
  vi.useFakeTimers()
  const { page, scopes, complete, dispose, terminals } = setup()
  complete()
  try {
    vi.advanceTimersByTime(RECONNECT_WITHIN_MS - 1000)
    const unblock = terminals.beginStart(fakePage(2), root, 'posix')
    const attach = terminals.attachSession(id, { cols: 80, rows: 24 }, page, {
      environment: root,
      lookUp: async () => undefined,
      check: async () => false
    })
    vi.advanceTimersByTime(RECONNECT_WITHIN_MS)
    unblock()
    expect(await attach).toEqual({ ok: true, attached: false })
    vi.advanceTimersByTime(999)
    expect(dispose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    scopes.dispose()
  }
})
