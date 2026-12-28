import { expect, it, vi } from 'vitest'
import type { TerminalDependencies } from '@src/main/ipc/routes/terminal'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { ENVIRONMENT, world } from './terminal-route-harness'

const cwd = absolutePath('/kopie')
const model = 'gemini-pro'
const command = { file: 'cli', args: [], env: {}, startMarker: null }
const id = sid('direkt')
const connection = '00000000-0000-4000-8000-000000000a17'

it('prüft Gemini im neuen Fenster mit dem Modell der gestarteten PTY und zeigt den Puffer vor der laufenden Ausgabe', async () => {
  const allowed = vi.fn<NonNullable<TerminalDependencies['terminalAllowed']>>(() => true)
  const app = world(allowed)
  const old = fakePage(1)
  const next = fakePage(2)
  app.terminals.beginStart(
    old,
    ENVIRONMENT,
    'posix'
  )({
    id,
    direct: true,
    directCommand: { command, cwd, instanceId: 'gemini' },
    launch: { root: ENVIRONMENT, cwd, model }
  })
  expect(await app.attach(id, old)).toEqual({ ok: true, attached: true })
  const pty = app.ptys.last()
  old.close()
  app.scopes.endScopeOf(old)
  pty.output('im Kern')
  allowed.mockClear()
  expect(await app.attach(id, next, connection)).toEqual({ ok: true, attached: true })
  expect(allowed).toHaveBeenLastCalledWith(ENVIRONMENT, cwd, model, 'gemini')
  pty.output('danach')
  expect(
    next.send.mock.calls.filter(([channel]) => channel === 'terminal.data').map(([, value]) => value)
  ).toMatchObject([
    { phase: 'replay', data: 'im Kern', connection },
    { phase: 'live', data: 'danach', connection }
  ])
  expect(app.ptys.spawned).toHaveLength(1)
  pty.exit()
})

it('verweigert Codex in einer fremden Umgebung und nach Widerruf unmittelbar vor der Übernahme', async () => {
  const allowed = vi.fn<NonNullable<TerminalDependencies['terminalAllowed']>>(() => true)
  const app = world(allowed)
  const next = fakePage(2)
  expect(
    await app.terminals.startCoreDirect({ id, environment: ENVIRONMENT, command, cwd, instanceId: 'codex-zwei' })
  ).toBe(true)
  const pty = app.ptys.last()
  pty.output('privat')
  app.registry.environmentOf.mockReturnValue({ path: absolutePath('/fremd'), name: 'fremd' })
  expect(await app.attach(id, next, connection)).toMatchObject({ ok: false, failure: { kind: 'elsewhere' } })
  app.registry.environmentOf.mockReturnValue({ path: ENVIRONMENT, name: 'hier' })
  allowed.mockReturnValueOnce(true).mockReturnValueOnce(false)
  expect(await app.attach(id, next, connection)).toMatchObject({ ok: false, failure: { kind: 'invalid-input' } })
  expect(allowed).toHaveBeenLastCalledWith(ENVIRONMENT, cwd, undefined, 'codex-zwei')
  expect(pty.resized).toEqual([])
  expect(next.send).not.toHaveBeenCalled()
  expect(await app.attach(id, next, connection)).toEqual({ ok: true, attached: true })
  expect(next.send).toHaveBeenCalledWith('terminal.data', expect.objectContaining({ phase: 'replay', data: 'privat' }))
  expect(app.ptys.spawned).toHaveLength(1)
  pty.exit()
})
