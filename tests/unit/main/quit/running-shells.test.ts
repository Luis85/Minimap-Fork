import { describe, expect, it, vi } from 'vitest'
import { runningShells, SHELL_PROGRAMS_LIMIT_MS } from '@src/main/quit/running-shells'
import { fakePage } from '@tests/fakes/connection'
import { testTerminals } from '@tests/fakes/terminal-registry'
import { fakePtyPort } from '@tests/fakes/pty'
import { sid } from '@tests/fakes/session-id'
import { absolutePath } from '@src/shared/brands'
import { createConnectionScopes } from '@src/main/page/connection-scope'

const owner = fakePage(3)

describe('Shells mit laufendem Programm zählen (terminal/44)', () => {
  it('zählt nur, wo ein Programm läuft, auch ohne Namen; mit Zeitgrenze, ohne Fenster für alle', async () => {
    const shellPrograms = vi.fn(async () => [
      { owner, shellId: 'a', program: { running: true, command: 'npm run dev' } },
      { owner, shellId: 'b', program: { running: false } },
      { owner, shellId: 'c', program: { running: true } }
    ])
    expect(await runningShells({ shellPrograms })).toBe(2)
    expect(shellPrograms).toHaveBeenCalledWith({ limitMs: SHELL_PROGRAMS_LIMIT_MS })
  })

  it('mit Fenster nur dessen Shells', async () => {
    const shellPrograms = vi.fn(async () => [])
    expect(await runningShells({ shellPrograms }, owner)).toBe(0)
    expect(shellPrograms).toHaveBeenCalledWith({ owner, limitMs: SHELL_PROGRAMS_LIMIT_MS })
  })
})

it('zählt den Agenten-Tab nur beim gezielten Schließen als laufendes Programm', async () => {
  const scopes = createConnectionScopes(vi.fn())
  const ptys = fakePtyPort({ startedAtOnce: true })
  const command = { file: 'codex', args: [], env: {}, startMarker: null }
  const cwd = absolutePath('/repo')
  const terminals = testTerminals({
    attachSession: () => command,
    pty: ptys.port,
    log: { info: vi.fn() },
    scopeOf: scopes.scopeOf,
    runtimeEnvironment: () => cwd
  })
  const id = sid('codex')
  try {
    expect(
      await terminals.startCoreDirect({
        id,
        cwd,
        environment: cwd,
        instanceId: 'codex',
        command,
        tab: owner,
        canShow: () => true
      })
    ).toBe(true)
    expect(await terminals.shellPrograms({ owner, shellId: 'agent-' + id })).toMatchObject([
      { program: { running: true } }
    ])
    expect(await runningShells(terminals, owner)).toBe(0)
    // Beim Beenden zählt quit.ts die direkte PTY aus dem Kern und damit auch ohne Tab.
    expect(await runningShells(terminals)).toBe(0)
    scopes.endScopeOf(owner)
    expect(terminals.hasDirectSessions()).toBe(true)
    expect(ptys.last().kills).toEqual([])
  } finally {
    scopes.dispose()
    ptys.port.shutdown()
  }
})
