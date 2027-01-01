import { observeTerminal } from '@src/main/terminal/terminal-observer'
import { sid } from '@tests/fakes/session-id'
import { tid } from '@tests/fakes/terminal-id'
import { expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { testTerminals as createTerminals } from '@tests/fakes/terminal-registry'
import { absolutePath } from '@src/shared/brands'
import { fakePtyPort } from '@tests/fakes/pty'
import { log, platform, settle, window } from './terminals.testutil'

it('meldet nur bestätigte Starts und unterscheidet ein schnelles Ende vom Verlust des Helfers', async () => {
  const scopes = createConnectionScopes(vi.fn())
  const command = { file: '/bin/zsh', args: [], env: {}, name: 'zsh' }
  const size = { cols: 80, rows: 24 }
  const ptys = fakePtyPort({ startedAtOnce: false })
  const finish = vi.fn()
  const runtime = vi.fn(() => finish)
  const environment = absolutePath('/projekt')
  const shells = createTerminals({
    attachSession: () => platform.claudeTerminal([]),
    pty: ptys.port,
    log,
    scopeOf: scopes.scopeOf,
    runtime,
    runtimeEnvironment: () => environment
  })
  const owner = window()
  const open = (id: string) => shells.openShell(owner, id, size, { command, cwd: '/anderer-ordner' })
  open('a')
  ptys.last().exit({ kind: 'open-failed', error: 'Fehler' })
  await settle()
  expect(runtime).not.toHaveBeenCalled()
  open('b')
  ptys.last().start()
  ptys.last().exit()
  await settle()
  shells.openShell(owner, 'c', size, { command, cwd: '/anderer-ordner', agent: 'codex' })
  ptys.last().start()
  await settle()
  ptys.port.shutdown()
  scopes.dispose()
  expect(runtime.mock.calls).toEqual([
    [expect.stringMatching(/^t[0-9]+$/), environment, undefined],
    [expect.stringMatching(/^t[0-9]+$/), environment, 'codex']
  ])
  expect(finish.mock.calls).toEqual([['ended'], ['unknown']])
})

it('erfasst nur eigene Starts und ordnet sie dem Fenster beim Start zu', () => {
  const environment = absolutePath('/projekt')
  const page = window()
  const id = sid('chat')
  const live = vi.fn()
  const trackSession = vi.fn(() => ({ live, end: vi.fn() }))
  const observer = { runtimeEnvironment: () => environment, trackSession }
  const pty = { pid: () => 25 }
  observeTerminal(observer, page, tid(1), { pty })
  expect(trackSession).not.toHaveBeenCalled()
  const direct = observeTerminal(observer, page, tid(2), { pty, direct: { id, cwd: environment, instanceId: 'codex' } })
  direct.started()
  expect(trackSession).toHaveBeenCalledWith({
    owner: page.id,
    terminalId: tid(2),
    kind: 'terminal',
    environment,
    cwd: environment,
    handle: id,
    provider: 'codex'
  })
  expect(live).toHaveBeenCalledWith(25)
  const shellInfo = { shell: 'bash', folder: environment }
  observeTerminal(observer, page, tid(3), { pty, shellInfo })
  expect(trackSession).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'shell', provider: 'bash' }))
  observeTerminal(observer, page, tid(4), { pty, shellInfo: { ...shellInfo, sessionId: id, agent: 'claude' } })
  expect(trackSession).toHaveBeenLastCalledWith(
    expect.objectContaining({ kind: 'terminal', handle: id, provider: 'claude' })
  )
})
